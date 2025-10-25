import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/models/user_model.dart';
import '../../../core/services/api_service.dart';

abstract class AuthRepository {
  Future<UserModel?> getCurrentUser();
  Future<UserModel> signInWithGoogle();
  Future<UserModel> signInWithEmail(String email, String password);
  Future<UserModel> signUpWithEmail(String email, String password, String username);
  Future<void> signOut();
  Future<void> updateProfile(UserModel user);
}

class AuthRepositoryImpl implements AuthRepository {
  @override
  Future<UserModel?> getCurrentUser() async {
    try {
      final response = await ApiService.getCurrentUser();
      return UserModel.fromJson(response['user']);
    } catch (e) {
      return null;
    }
  }
  
  @override
  Future<UserModel> signInWithGoogle() async {
    // TODO: Implement Google Sign In
    throw UnimplementedError('Google Sign In not implemented yet');
  }
  
  @override
  Future<UserModel> signInWithEmail(String email, String password) async {
    final response = await ApiService.signInWithEmail(email, password);
    return UserModel.fromJson(response['user']);
  }
  
  @override
  Future<UserModel> signUpWithEmail(String email, String password, String username) async {
    final response = await ApiService.signUpWithEmail(email, password, username, username);
    return UserModel.fromJson(response['user']);
  }
  
  @override
  Future<void> signOut() async {
    await ApiService.signOut();
  }
  
  @override
  Future<void> updateProfile(UserModel user) async {
    await ApiService.updateProfile(user.toJson());
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepositoryImpl();
});
