import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static const String baseUrl = 'http://localhost:3000/api';
  static const Duration timeout = Duration(seconds: 30);
  
  static String? _token;
  
  static Future<void> setToken(String token) async {
    _token = token;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('auth_token', token);
  }
  
  static Future<String?> getToken() async {
    if (_token != null) return _token;
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('auth_token');
    return _token;
  }
  
  static Future<void> clearToken() async {
    _token = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token');
  }
  
  static Map<String, String> get _headers => {
    'Content-Type': 'application/json',
    if (_token != null) 'Authorization': 'Bearer $_token',
  };
  
  static Future<Map<String, dynamic>> _handleResponse(http.Response response) async {
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return json.decode(response.body);
    } else {
      final error = json.decode(response.body);
      throw ApiException(
        message: error['message'] ?? 'An error occurred',
        statusCode: response.statusCode,
      );
    }
  }
  
  // Auth endpoints
  static Future<Map<String, dynamic>> signInWithEmail(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: _headers,
      body: json.encode({'email': email, 'password': password}),
    ).timeout(timeout);
    
    final data = await _handleResponse(response);
    if (data['token'] != null) {
      await setToken(data['token']);
    }
    return data;
  }
  
  static Future<Map<String, dynamic>> signUpWithEmail(
    String email, 
    String password, 
    String username, 
    String displayName
  ) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/register'),
      headers: _headers,
      body: json.encode({
        'email': email,
        'password': password,
        'username': username,
        'displayName': displayName,
      }),
    ).timeout(timeout);
    
    final data = await _handleResponse(response);
    if (data['token'] != null) {
      await setToken(data['token']);
    }
    return data;
  }
  
  static Future<Map<String, dynamic>> signInWithGoogle(
    String googleId,
    String email,
    String displayName,
    String? profileImageUrl,
  ) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/google'),
      headers: _headers,
      body: json.encode({
        'googleId': googleId,
        'email': email,
        'displayName': displayName,
        'profileImageUrl': profileImageUrl,
      }),
    ).timeout(timeout);
    
    final data = await _handleResponse(response);
    if (data['token'] != null) {
      await setToken(data['token']);
    }
    return data;
  }
  
  static Future<Map<String, dynamic>> getCurrentUser() async {
    final response = await http.get(
      Uri.parse('$baseUrl/auth/me'),
      headers: _headers,
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> userData) async {
    final response = await http.put(
      Uri.parse('$baseUrl/auth/profile'),
      headers: _headers,
      body: json.encode(userData),
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  static Future<void> signOut() async {
    await http.post(
      Uri.parse('$baseUrl/auth/logout'),
      headers: _headers,
    ).timeout(timeout);
    await clearToken();
  }
  
  // Content endpoints
  static Future<Map<String, dynamic>> getContentFeed({
    int page = 1,
    int limit = 20,
    String? category,
    String? contentType,
    bool trending = false,
  }) async {
    final queryParams = {
      'page': page.toString(),
      'limit': limit.toString(),
      if (category != null) 'category': category,
      if (contentType != null) 'contentType': contentType,
      if (trending) 'trending': 'true',
    };
    
    final uri = Uri.parse('$baseUrl/content/feed').replace(
      queryParameters: queryParams,
    );
    
    final response = await http.get(uri, headers: _headers).timeout(timeout);
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> getContent(String id) async {
    final response = await http.get(
      Uri.parse('$baseUrl/content/$id'),
      headers: _headers,
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> likeContent(String id) async {
    final response = await http.post(
      Uri.parse('$baseUrl/content/$id/like'),
      headers: _headers,
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> useContent(String id) async {
    final response = await http.post(
      Uri.parse('$baseUrl/content/$id/use'),
      headers: _headers,
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> getSimilarContent(String id, {int limit = 10}) async {
    final response = await http.get(
      Uri.parse('$baseUrl/content/$id/similar?limit=$limit'),
      headers: _headers,
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> uploadContent({
    required File file,
    required String title,
    String? description,
    String? categoryId,
    List<String>? tags,
    bool isTemplate = true,
    bool isPublic = true,
  }) async {
    final request = http.MultipartRequest(
      'POST',
      Uri.parse('$baseUrl/content/upload'),
    );
    
    request.headers.addAll({
      if (_token != null) 'Authorization': 'Bearer $_token',
    });
    
    request.fields['title'] = title;
    if (description != null) request.fields['description'] = description;
    if (categoryId != null) request.fields['categoryId'] = categoryId;
    if (tags != null) request.fields['tags'] = json.encode(tags);
    request.fields['isTemplate'] = isTemplate.toString();
    request.fields['isPublic'] = isPublic.toString();
    
    request.files.add(await http.MultipartFile.fromPath('file', file.path));
    
    final streamedResponse = await request.send().timeout(timeout);
    final response = await http.Response.fromStream(streamedResponse);
    
    return await _handleResponse(response);
  }
  
  // AI endpoints
  static Future<Map<String, dynamic>> getRecommendations({
    String type = 'personalized',
    int limit = 20,
    String? contentId,
  }) async {
    final queryParams = {
      'type': type,
      'limit': limit.toString(),
      if (contentId != null) 'contentId': contentId,
    };
    
    final uri = Uri.parse('$baseUrl/ai/recommendations').replace(
      queryParameters: queryParams,
    );
    
    final response = await http.get(uri, headers: _headers).timeout(timeout);
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> generateTemplate({
    required String contentType,
    String? style,
    String? prompt,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/ai/generate-template'),
      headers: _headers,
      body: json.encode({
        'contentType': contentType,
        if (style != null) 'style': style,
        if (prompt != null) 'prompt': prompt,
      }),
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  static Future<Map<String, dynamic>> getContentInsights(String contentId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/ai/insights/$contentId'),
      headers: _headers,
    ).timeout(timeout);
    
    return await _handleResponse(response);
  }
  
  // Categories
  static Future<List<Map<String, dynamic>>> getCategories() async {
    final response = await http.get(
      Uri.parse('$baseUrl/categories'),
      headers: _headers,
    ).timeout(timeout);
    
    final data = await _handleResponse(response);
    return List<Map<String, dynamic>>.from(data['categories'] ?? []);
  }
}

class ApiException implements Exception {
  final String message;
  final int statusCode;
  
  const ApiException({
    required this.message,
    required this.statusCode,
  });
  
  @override
  String toString() => 'ApiException: $message (Status: $statusCode)';
}

