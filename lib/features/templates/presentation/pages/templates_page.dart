import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_staggered_grid_view/flutter_staggered_grid_view.dart';

import '../../../core/theme/app_theme.dart';
import '../../content/domain/models/content_model.dart';
import '../../content/presentation/widgets/content_card.dart';

class TemplatesPage extends ConsumerStatefulWidget {
  const TemplatesPage({super.key});

  @override
  ConsumerState<TemplatesPage> createState() => _TemplatesPageState();
}

class _TemplatesPageState extends ConsumerState<TemplatesPage>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  String _selectedCategory = 'All';
  String _selectedFilter = 'All';

  final List<String> _categories = [
    'All',
    'Trending',
    'Personal',
    'Business',
    'Creative',
    'Tech',
  ];

  final List<String> _filters = [
    'All',
    'Video',
    'Image',
    'Text',
  ];

  // Mock data for demonstration
  final List<ContentModel> _templates = [
    ContentModel(
      id: '1',
      userId: 'user1',
      title: 'Travel Adventure Post',
      description: 'Perfect for your next travel post',
      contentType: 'video',
      fileUrl: 'https://picsum.photos/300/400?random=1',
      thumbnailUrl: 'https://picsum.photos/300/400?random=1',
      duration: 30,
      likeCount: 1250,
      useCount: 89,
      username: 'creator1',
      displayName: 'Travel Creator',
      profileImageUrl: 'https://picsum.photos/50/50?random=1',
      tags: ['travel', 'adventure', 'viral'],
    ),
    ContentModel(
      id: '2',
      userId: 'user2',
      title: 'Fashion Look Template',
      description: 'Stylish outfit inspiration',
      contentType: 'image',
      fileUrl: 'https://picsum.photos/300/400?random=2',
      thumbnailUrl: 'https://picsum.photos/300/400?random=2',
      likeCount: 890,
      useCount: 45,
      username: 'creator2',
      displayName: 'Fashion Guru',
      profileImageUrl: 'https://picsum.photos/50/50?random=2',
      tags: ['fashion', 'style', 'outfit'],
    ),
    ContentModel(
      id: '3',
      userId: 'user3',
      title: 'Food Recipe Card',
      description: 'Delicious recipe template',
      contentType: 'text',
      fileUrl: 'https://picsum.photos/300/400?random=3',
      thumbnailUrl: 'https://picsum.photos/300/400?random=3',
      likeCount: 2100,
      useCount: 156,
      username: 'creator3',
      displayName: 'Chef Master',
      profileImageUrl: 'https://picsum.photos/50/50?random=3',
      tags: ['food', 'recipe', 'cooking'],
    ),
    ContentModel(
      id: '4',
      userId: 'user4',
      title: 'Business Presentation',
      description: 'Professional business template',
      contentType: 'image',
      fileUrl: 'https://picsum.photos/300/400?random=4',
      thumbnailUrl: 'https://picsum.photos/300/400?random=4',
      likeCount: 650,
      useCount: 32,
      username: 'creator4',
      displayName: 'Business Pro',
      profileImageUrl: 'https://picsum.photos/50/50?random=4',
      tags: ['business', 'professional', 'presentation'],
    ),
    ContentModel(
      id: '5',
      userId: 'user5',
      title: 'Creative Art Template',
      description: 'Artistic and creative design',
      contentType: 'video',
      fileUrl: 'https://picsum.photos/300/400?random=5',
      thumbnailUrl: 'https://picsum.photos/300/400?random=5',
      duration: 45,
      likeCount: 1800,
      useCount: 98,
      username: 'creator5',
      displayName: 'Art Creator',
      profileImageUrl: 'https://picsum.photos/50/50?random=5',
      tags: ['art', 'creative', 'design'],
    ),
    ContentModel(
      id: '6',
      userId: 'user6',
      title: 'Tech Innovation Post',
      description: 'Modern tech template',
      contentType: 'image',
      fileUrl: 'https://picsum.photos/300/400?random=6',
      thumbnailUrl: 'https://picsum.photos/300/400?random=6',
      likeCount: 950,
      useCount: 67,
      username: 'creator6',
      displayName: 'Tech Innovator',
      profileImageUrl: 'https://picsum.photos/50/50?random=6',
      tags: ['tech', 'innovation', 'modern'],
    ),
  ];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.backgroundWhite,
      body: SafeArea(
        child: Column(
          children: [
            // Header
            _buildHeader(),
            
            // Tab bar
            _buildTabBar(),
            
            // Content
            Expanded(
              child: TabBarView(
                controller: _tabController,
                children: [
                  _buildTemplatesGrid(),
                  _buildCategoriesView(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          // Logo
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: AppTheme.primaryGradient,
            ),
            child: const Center(
              child: Text(
                'D',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                ),
              ),
            ),
          ),
          
          const SizedBox(width: 12),
          
          // App name
          const Text(
            'DESYNEST',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: AppTheme.textPrimary,
            ),
          ),
          
          const Spacer(),
          
          // Action buttons
          Row(
            children: [
              IconButton(
                onPressed: () {
                  // TODO: Search
                },
                icon: const Icon(
                  Icons.search,
                  color: AppTheme.textPrimary,
                ),
              ),
              IconButton(
                onPressed: () {
                  // TODO: Filter
                },
                icon: const Icon(
                  Icons.tune,
                  color: AppTheme.textPrimary,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildTabBar() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(
        color: AppTheme.backgroundGray,
        borderRadius: BorderRadius.circular(12),
      ),
      child: TabBar(
        controller: _tabController,
        indicator: BoxDecoration(
          color: AppTheme.primaryGreen,
          borderRadius: BorderRadius.circular(12),
        ),
        labelColor: Colors.white,
        unselectedLabelColor: AppTheme.textSecondary,
        labelStyle: const TextStyle(
          fontWeight: FontWeight.w600,
          fontSize: 14,
        ),
        tabs: const [
          Tab(text: 'Templates'),
          Tab(text: 'Categories'),
        ],
      ),
    );
  }

  Widget _buildTemplatesGrid() {
    return Column(
      children: [
        // Filter chips
        _buildFilterChips(),
        
        // Templates grid
        Expanded(
          child: MasonryGridView.count(
            padding: const EdgeInsets.all(16),
            crossAxisCount: 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            itemCount: _templates.length,
            itemBuilder: (context, index) {
              final template = _templates[index];
              return ContentCard(
                content: template,
                onTap: () {
                  // TODO: Navigate to template detail
                },
                onLike: () {
                  // TODO: Like template
                },
                onUse: () {
                  // TODO: Use template
                },
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChips() {
    return Container(
      height: 50,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: ListView(
        scrollDirection: Axis.horizontal,
        children: [
          // Categories
          ..._categories.map((category) {
            final isSelected = _selectedCategory == category;
            return Padding(
              padding: const EdgeInsets.only(right: 8),
              child: FilterChip(
                label: Text(category),
                selected: isSelected,
                onSelected: (selected) {
                  setState(() {
                    _selectedCategory = category;
                  });
                },
                selectedColor: AppTheme.primaryGreen.withOpacity(0.2),
                checkmarkColor: AppTheme.primaryGreen,
                labelStyle: TextStyle(
                  color: isSelected ? AppTheme.primaryGreen : AppTheme.textSecondary,
                  fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildCategoriesView() {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: GridView.builder(
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          childAspectRatio: 1.2,
        ),
        itemCount: _categories.length,
        itemBuilder: (context, index) {
          final category = _categories[index];
          return _buildCategoryCard(category, index);
        },
      ),
    );
  }

  Widget _buildCategoryCard(String category, int index) {
    final colors = [
      AppTheme.primaryGreen,
      AppTheme.primaryPurple,
      AppTheme.accentPink,
      AppTheme.primaryBlue,
      AppTheme.primaryGreen,
      AppTheme.primaryPurple,
    ];

    final icons = [
      Icons.apps,
      Icons.trending_up,
      Icons.favorite,
      Icons.business,
      Icons.palette,
      Icons.phone_android,
    ];

    final color = colors[index % colors.length];
    final icon = icons[index % icons.length];

    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedCategory = category;
          _tabController.animateTo(0);
        });
      },
      child: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              color.withOpacity(0.8),
              color.withOpacity(0.6),
            ],
          ),
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(0.3),
              blurRadius: 8,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 48,
              color: Colors.white,
            ),
            const SizedBox(height: 12),
            Text(
              category,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 4),
            Text(
              '${_getCategoryCount(category)} templates',
              style: const TextStyle(
                color: Colors.white70,
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }

  int _getCategoryCount(String category) {
    if (category == 'All') return _templates.length;
    return _templates.where((template) {
      switch (category) {
        case 'Trending':
          return template.likeCount > 1000;
        case 'Personal':
          return template.tags.contains('personal') || template.tags.contains('lifestyle');
        case 'Business':
          return template.tags.contains('business') || template.tags.contains('professional');
        case 'Creative':
          return template.tags.contains('creative') || template.tags.contains('art');
        case 'Tech':
          return template.tags.contains('tech') || template.tags.contains('innovation');
        default:
          return true;
      }
    }).length;
  }
}

