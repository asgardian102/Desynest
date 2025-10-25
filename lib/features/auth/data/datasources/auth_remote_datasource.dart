import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/models/user_model.dart';

abstract class AuthRemoteDataSource {
  Future<UserModel?> getCurrentUser();
  Future<UserModel> signInWithGoogle();
  Future<UserModel> signInWithEmail(String email, String password);
  Future<UserModel> signUpWithEmail(String email, String password, String username);
  Future<void> signOut();
  Future<void> updateProfile(UserModel user);
}

class AuthRemoteDataSourceImpl implements AuthRemoteDataSource {
  final FirebaseAuth _firebaseAuth;
  final GoogleSignIn _googleSignIn;
  
  AuthRemoteDataSourceImpl(this._firebaseAuth, this._googleSignIn);
  
  @override
  Future<UserModel?> getCurrentUser() async {
    final user = _firebaseAuth.currentUser;
    if (user == null) return null;
    
    return UserModel(
      id: user.uid,
      email: user.email ?? '',
      username: user.displayName?.split(' ').first,
      displayName: user.displayName,
      profileImageUrl: user.photoURL,
    );
  }
  
  @override
  Future<UserModel> signInWithGoogle() async {
    final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
    if (googleUser == null) {
      throw Exception('Google sign in was cancelled');
    }
    
    final GoogleSignInAuthentication googleAuth = await googleUser.authentication;
    final credential = GoogleAuthProvider.credential(
      accessToken: googleAuth.accessToken,
      idToken: googleAuth.idToken,
    );
    
    final userCredential = await _firebaseAuth.signInWithCredential(credential);
    final user = userCredential.user;
    
    if (user == null) {
      throw Exception('Failed to sign in with Google');
    }
    
    return UserModel(
      id: user.uid,
      email: user.email ?? '',
      username: user.displayName?.split(' ').first,
      displayName: user.displayName,
      profileImageUrl: user.photoURL,
    );
  }
  
  @override
  Future<UserModel> signInWithEmail(String email, String password) async {
    final userCredential = await _firebaseAuth.signInWithEmailAndPassword(
      email: email,
      password: password,
    );
    
    final user = userCredential.user;
    if (user == null) {
      throw Exception('Failed to sign in with email');
    }
    
    return UserModel(
      id: user.uid,
      email: user.email ?? '',
      username: user.displayName?.split(' ').first,
      displayName: user.displayName,
      profileImageUrl: user.photoURL,
    );
  }
  
  @override
  Future<UserModel> signUpWithEmail(String email, String password, String username) async {
    final userCredential = await _firebaseAuth.createUserWithEmailAndPassword(
      email: email,
      password: password,
    );
    
    final user = userCredential.user;
    if (user == null) {
      throw Exception('Failed to create account');
    }
    
    await user.updateDisplayName(username);
    
    return UserModel(
      id: user.uid,
      email: user.email ?? '',
      username: username,
      displayName: username,
    );
  }
  
  @override
  Future<void> signOut() async {
    await Future.wait([
      _firebaseAuth.signOut(),
      _googleSignIn.signOut(),
    ]);
  }
  
  @override
  Future<void> updateProfile(UserModel user) async {
    final currentUser = _firebaseAuth.currentUser;
    if (currentUser == null) {
      throw Exception('No user signed in');
    }
    
    await currentUser.updateDisplayName(user.displayName);
    if (user.profileImageUrl != null) {
      await currentUser.updatePhotoURL(user.profileImageUrl);
    }
  }
}

final authRemoteDataSourceProvider = Provider<AuthRemoteDataSource>((ref) {
  return AuthRemoteDataSourceImpl(
    FirebaseAuth.instance,
    GoogleSignIn(),
  );
});

