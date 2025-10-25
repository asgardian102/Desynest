import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:video_player/video_player.dart';

import '../../../core/theme/app_theme.dart';
import '../../content/domain/models/content_model.dart';
import '../../content/presentation/widgets/content_card.dart';
import '../../content/presentation/widgets/video_player_widget.dart';

class BeatsPage extends ConsumerStatefulWidget {
  const BeatsPage({super.key});

  @override
  ConsumerState<BeatsPage> createState() => _BeatsPageState();
}

class _BeatsPageState extends ConsumerState<BeatsPage> {
  final PageController _pageController = PageController();
  int _currentIndex = 0;
  
  // Mock data for demonstration
  final List<ContentModel> _contentList = [
    ContentModel(
      id: '1',
      userId: 'user1',
      title: 'Travel Adventure',
      description: 'Perfect for your next travel post',
      contentType: 'video',
      fileUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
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
      title: 'Fashion Look',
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
      title: 'Food Recipe',
      description: 'Delicious recipe template',
      contentType: 'video',
      fileUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_2mb.mp4',
      thumbnailUrl: 'https://picsum.photos/300/400?random=3',
      duration: 45,
      likeCount: 2100,
      useCount: 156,
      username: 'creator3',
      displayName: 'Chef Master',
      profileImageUrl: 'https://picsum.photos/50/50?random=3',
      tags: ['food', 'recipe', 'cooking'],
    ),
  ];

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          // Full screen content
          PageView.builder(
            controller: _pageController,
            scrollDirection: Axis.vertical,
            onPageChanged: (index) {
              setState(() {
                _currentIndex = index;
              });
            },
            itemCount: _contentList.length,
            itemBuilder: (context, index) {
              final content = _contentList[index];
              return _buildContentItem(content);
            },
          ),
          
          // Top overlay
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: Container(
              padding: const EdgeInsets.only(top: 50, left: 16, right: 16),
              child: Row(
                children: [
                  // Profile
                  CircleAvatar(
                    radius: 20,
                    backgroundColor: AppTheme.primaryGreen,
                    child: const Text(
                      'D',
                      style: TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  
                  const SizedBox(width: 12),
                  
                  const Text(
                    'DESYNEST',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  
                  const Spacer(),
                  
                  // Action buttons
                  IconButton(
                    onPressed: () {
                      // TODO: Search
                    },
                    icon: const Icon(
                      Icons.search,
                      color: Colors.white,
                    ),
                  ),
                  IconButton(
                    onPressed: () {
                      // TODO: Messages
                    },
                    icon: const Icon(
                      Icons.chat_bubble_outline,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
            ),
          ),
          
          // Bottom overlay
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: Container(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  // Left side - User info and actions
                  Expanded(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // User info
                        Row(
                          children: [
                            CircleAvatar(
                              radius: 20,
                              backgroundImage: _contentList[_currentIndex].profileImageUrl != null
                                  ? NetworkImage(_contentList[_currentIndex].profileImageUrl!)
                                  : null,
                              child: _contentList[_currentIndex].profileImageUrl == null
                                  ? const Icon(Icons.person, color: Colors.white)
                                  : null,
                            ),
                            const SizedBox(width: 12),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  _contentList[_currentIndex].displayName ?? 'Unknown',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.bold,
                                    fontSize: 16,
                                  ),
                                ),
                                Text(
                                  '@${_contentList[_currentIndex].username ?? 'user'}',
                                  style: const TextStyle(
                                    color: Colors.white70,
                                    fontSize: 14,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        
                        const SizedBox(height: 12),
                        
                        // Content info
                        Text(
                          _contentList[_currentIndex].title,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        
                        if (_contentList[_currentIndex].description != null) ...[
                          const SizedBox(height: 4),
                          Text(
                            _contentList[_currentIndex].description!,
                            style: const TextStyle(
                              color: Colors.white70,
                              fontSize: 14,
                            ),
                          ),
                        ],
                        
                        const SizedBox(height: 8),
                        
                        // Tags
                        Wrap(
                          spacing: 8,
                          children: _contentList[_currentIndex].tags.take(3).map((tag) {
                            return Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.white.withOpacity(0.2),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                '#$tag',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 12,
                                ),
                              ),
                            );
                          }).toList(),
                        ),
                      ],
                    ),
                  ),
                  
                  // Right side - Action buttons
                  Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Like button
                      _buildActionButton(
                        icon: Icons.favorite_border,
                        count: _contentList[_currentIndex].likeCount,
                        onTap: () {
                          // TODO: Like content
                        },
                      ),
                      
                      const SizedBox(height: 20),
                      
                      // Use button
                      _buildActionButton(
                        icon: Icons.add_circle_outline,
                        count: _contentList[_currentIndex].useCount,
                        onTap: () {
                          // TODO: Use as template
                        },
                      ),
                      
                      const SizedBox(height: 20),
                      
                      // Share button
                      _buildActionButton(
                        icon: Icons.share,
                        count: 0,
                        onTap: () {
                          // TODO: Share content
                        },
                      ),
                      
                      const SizedBox(height: 20),
                      
                      // More button
                      _buildActionButton(
                        icon: Icons.more_horiz,
                        count: 0,
                        onTap: () {
                          // TODO: Show more options
                        },
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
  
  Widget _buildContentItem(ContentModel content) {
    if (content.contentType == 'video') {
      return VideoPlayerWidget(
        videoUrl: content.fileUrl,
        thumbnailUrl: content.thumbnailUrl,
      );
    } else {
      return Container(
        width: double.infinity,
        height: double.infinity,
        decoration: BoxDecoration(
          image: DecorationImage(
            image: NetworkImage(content.fileUrl),
            fit: BoxFit.cover,
          ),
        ),
      );
    }
  }
  
  Widget _buildActionButton({
    required IconData icon,
    required int count,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.black.withOpacity(0.3),
              shape: BoxShape.circle,
            ),
            child: Icon(
              icon,
              color: Colors.white,
              size: 24,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            _formatCount(count),
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
  
  String _formatCount(int count) {
    if (count >= 1000000) {
      return '${(count / 1000000).toStringAsFixed(1)}M';
    } else if (count >= 1000) {
      return '${(count / 1000).toStringAsFixed(1)}K';
    } else {
      return count.toString();
    }
  }
}

