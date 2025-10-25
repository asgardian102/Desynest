import 'package:freezed_annotation/freezed_annotation.dart';

part 'content_model.freezed.dart';
part 'content_model.g.dart';

@freezed
class ContentModel with _$ContentModel {
  const factory ContentModel({
    required String id,
    required String userId,
    String? categoryId,
    required String title,
    String? description,
    required String contentType, // 'video', 'image', 'text'
    required String fileUrl,
    String? thumbnailUrl,
    int? duration, // in seconds for videos
    Map<String, dynamic>? dimensions,
    int? fileSize,
    @Default(true) bool isTemplate,
    @Default(true) bool isPublic,
    @Default(false) bool isFeatured,
    @Default(0) int viewCount,
    @Default(0) int likeCount,
    @Default(0) int useCount,
    DateTime? createdAt,
    DateTime? updatedAt,
    // User info
    String? username,
    String? displayName,
    String? profileImageUrl,
    // Category info
    String? categoryName,
    String? categoryColor,
    // Tags
    @Default([]) List<String> tags,
  }) = _ContentModel;

  factory ContentModel.fromJson(Map<String, dynamic> json) => _$ContentModelFromJson(json);
}

@freezed
class CategoryModel with _$CategoryModel {
  const factory CategoryModel({
    required String id,
    required String name,
    required String slug,
    String? description,
    String? iconUrl,
    String? color,
    DateTime? createdAt,
  }) = _CategoryModel;

  factory CategoryModel.fromJson(Map<String, dynamic> json) => _$CategoryModelFromJson(json);
}

@freezed
class TagModel with _$TagModel {
  const factory TagModel({
    required String id,
    required String name,
    required String slug,
    @Default(0) int usageCount,
    DateTime? createdAt,
  }) = _TagModel;

  factory TagModel.fromJson(Map<String, dynamic> json) => _$TagModelFromJson(json);
}

