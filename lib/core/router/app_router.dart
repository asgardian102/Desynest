import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/auth_provider.dart';
import '../../features/auth/presentation/pages/splash_page.dart';
import '../../features/auth/presentation/pages/signin_page.dart';
import '../../features/home/presentation/pages/home_page.dart';
import '../../features/beats/presentation/pages/beats_page.dart';
import '../../features/templates/presentation/pages/templates_page.dart';
import '../../features/create/presentation/pages/create_page.dart';
import '../../features/nests/presentation/pages/nests_page.dart';
import '../../features/profile/presentation/pages/profile_page.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authProvider);
  
  return GoRouter(
    initialLocation: '/splash',
    redirect: (context, state) {
      final isLoggedIn = authState.when(
        data: (user) => user != null,
        loading: () => false,
        error: (_, __) => false,
      );
      
      final isOnAuthPage = state.location.startsWith('/auth');
      final isOnSplash = state.location == '/splash';
      
      if (!isLoggedIn && !isOnAuthPage && !isOnSplash) {
        return '/auth/signin';
      }
      
      if (isLoggedIn && isOnAuthPage) {
        return '/home';
      }
      
      return null;
    },
    routes: [
      // Splash Screen
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashPage(),
      ),
      
      // Auth Routes
      GoRoute(
        path: '/auth/signin',
        builder: (context, state) => const SignInPage(),
      ),
      
      // Main App Routes
      ShellRoute(
        builder: (context, state, child) => MainShell(child: child),
        routes: [
          GoRoute(
            path: '/home',
            builder: (context, state) => const HomePage(),
          ),
          GoRoute(
            path: '/beats',
            builder: (context, state) => const BeatsPage(),
          ),
          GoRoute(
            path: '/templates',
            builder: (context, state) => const TemplatesPage(),
          ),
          GoRoute(
            path: '/create',
            builder: (context, state) => const CreatePage(),
          ),
          GoRoute(
            path: '/nests',
            builder: (context, state) => const NestsPage(),
          ),
          GoRoute(
            path: '/profile',
            builder: (context, state) => const ProfilePage(),
          ),
        ],
      ),
    ],
  );
});

class MainShell extends StatelessWidget {
  final Widget child;
  
  const MainShell({super.key, required this.child});
  
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: child,
      bottomNavigationBar: BottomNavigationBar(
        type: BottomNavigationBarType.fixed,
        currentIndex: _getCurrentIndex(context),
        onTap: (index) => _onTap(context, index),
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.play_arrow),
            label: 'Beats',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.palette),
            label: 'Templates',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.add_box),
            label: 'Create',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.more_horiz),
            label: 'Nests',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.person),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
  
  int _getCurrentIndex(BuildContext context) {
    final location = GoRouterState.of(context).location;
    switch (location) {
      case '/beats':
        return 0;
      case '/templates':
        return 1;
      case '/create':
        return 2;
      case '/nests':
        return 3;
      case '/profile':
        return 4;
      default:
        return 0;
    }
  }
  
  void _onTap(BuildContext context, int index) {
    switch (index) {
      case 0:
        context.go('/beats');
        break;
      case 1:
        context.go('/templates');
        break;
      case 2:
        context.go('/create');
        break;
      case 3:
        context.go('/nests');
        break;
      case 4:
        context.go('/profile');
        break;
    }
  }
}

