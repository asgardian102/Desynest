import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'dart:io';

import '../../domain/models/content_model.dart';
import '../../../core/services/api_service.dart';

abstract class ContentRepository {
  Future<List<ContentModel>> getContentFeed({
    int page = 1,
    int limit = 20,
    String? category,
    String? contentType,
    bool trending = false,
  });
  
  Future<ContentModel> getContent(String id);
  Future<bool> likeContent(String id);
  Future<bool> useContent(String id);
  Future<List<ContentModel>> getSimilarContent(String id, {int limit = 10});
  Future<ContentModel> uploadContent({
    required File file,
    required String title,
    String? description,
    String? categoryId,
    List<String>? tags,
    bool isTemplate = true,
    bool isPublic = true,
  });
  Future<List<CategoryModel>> getCategories();
}

class ContentRepositoryImpl implements ContentRepository {
  @override
  Future<List<ContentModel>> getContentFeed({
    int page = 1,
    int limit = 20,
    String? category,
    String? contentType,
    bool trending = false,
  }) async {
    try {
      final response = await ApiService.getContentFeed(
        page: page,
        limit: limit,
        category: category,
        contentType: contentType,
        trending: trending,
      );
      
      final contentList = response['content'] as List<dynamic>;
      return contentList
          .map((json) => ContentModel.fromJson(json as Map<String, dynamic>))
          .toList();
    } catch (e) {
      throw ContentException('Failed to fetch content feed: $e');
    }
  }
  
  @override
  Future<ContentModel> getContent(String id) async {
    try {
      final response = await ApiService.getContent(id);
      return ContentModel.fromJson(response['content'] as Map<String, dynamic>);
    } catch (e) {
      throw ContentException('Failed to fetch content: $e');
    }
  }
  
  @override
  Future<bool> likeContent(String id) async {
    try {
      final response = await ApiService.likeContent(id);
      return response['liked'] as bool? ?? false;
    } catch (e) {
      throw ContentException('Failed to like content: $e');
    }
  }
  
  @override
  Future<bool> useContent(String id) async {
    try {
      await ApiService.useContent(id);
      return true;
    } catch (e) {
      throw ContentException('Failed to use content: $e');
    }
  }
  
  @override
  Future<List<ContentModel>> getSimilarContent(String id, {int limit = 10}) async {
    try {
      final response = await ApiService.getSimilarContent(id, limit: limit);
      final similarList = response['similar'] as List<dynamic>;
      return similarList
          .map((json) => ContentModel.fromJson(json as Map<String, dynamic>))
          .toList();
    } catch (e) {
      throw ContentException('Failed to fetch similar content: $e');
    }
  }
  
  @override
  Future<ContentModel> uploadContent({
    required File file,
    required String title,
    String? description,
    String? categoryId,
    List<String>? tags,
    bool isTemplate = true,
    bool isPublic = true,
  }) async {
    try {
      final response = await ApiService.uploadContent(
        file: file,
        title: title,
        description: description,
        categoryId: categoryId,
        tags: tags,
        isTemplate: isTemplate,
        isPublic: isPublic,
      );
      
      return ContentModel.fromJson(response['content'] as Map<String, dynamic>);
    } catch (e) {
      throw ContentException('Failed to upload content: $e');
    }
  }
  
  @override
  Future<List<CategoryModel>> getCategories() async {
    try {
      final categories = await ApiService.getCategories();
      return categories
          .map((json) => CategoryModel.fromJson(json))
          .toList();
    } catch (e) {
      throw ContentException('Failed to fetch categories: $e');
    }
  }
}

final contentRepositoryProvider = Provider<ContentRepository>((ref) {
  return ContentRepositoryImpl();
});

class ContentException implements Exception {
  final String message;
  
  const ContentException(this.message);
  
  @override
  String toString() => 'ContentException: $message';
}

