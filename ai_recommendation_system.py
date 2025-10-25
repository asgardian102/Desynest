# AI Recommendation System for Desynest
# Python-based recommendation engine

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.cluster import KMeans
import psycopg2
import json
from typing import List, Dict, Tuple
import logging

class DesynestRecommendationEngine:
    def __init__(self, db_config: Dict):
        self.db_config = db_config
        self.vectorizer = TfidfVectorizer(max_features=1000, stop_words='english')
        self.logger = logging.getLogger(__name__)
        
    def get_db_connection(self):
        """Get database connection"""
        return psycopg2.connect(**self.db_config)
    
    def get_user_interactions(self, user_id: str) -> pd.DataFrame:
        """Get user's interaction history"""
        conn = self.get_db_connection()
        query = """
        SELECT c.id, c.title, c.description, c.content_type, c.category_id,
               c.like_count, c.use_count, c.view_count, c.created_at,
               array_agg(t.name) as tags
        FROM content c
        LEFT JOIN content_tags ct ON c.id = ct.content_id
        LEFT JOIN tags t ON ct.tag_id = t.id
        LEFT JOIN user_interactions ui ON c.id = ui.content_id
        WHERE ui.user_id = %s AND ui.interaction_type IN ('like', 'use', 'view')
        GROUP BY c.id, c.title, c.description, c.content_type, c.category_id,
                 c.like_count, c.use_count, c.view_count, c.created_at
        """
        return pd.read_sql(query, conn, params=[user_id])
    
    def get_trending_content(self, limit: int = 50) -> pd.DataFrame:
        """Get trending content based on engagement metrics"""
        conn = self.get_db_connection()
        query = """
        SELECT c.id, c.title, c.description, c.content_type, c.category_id,
               c.like_count, c.use_count, c.view_count, c.created_at,
               array_agg(t.name) as tags,
               (c.like_count * 0.4 + c.use_count * 0.6 + c.view_count * 0.1) as engagement_score
        FROM content c
        LEFT JOIN content_tags ct ON c.id = ct.content_id
        LEFT JOIN tags t ON ct.tag_id = t.id
        WHERE c.is_public = true AND c.created_at >= NOW() - INTERVAL '7 days'
        GROUP BY c.id, c.title, c.description, c.content_type, c.category_id,
                 c.like_count, c.use_count, c.view_count, c.created_at
        ORDER BY engagement_score DESC
        LIMIT %s
        """
        return pd.read_sql(query, conn, params=[limit])
    
    def get_similar_content(self, content_id: str, limit: int = 20) -> List[Dict]:
        """Find content similar to a given piece"""
        conn = self.get_db_connection()
        
        # Get the target content
        target_query = """
        SELECT c.id, c.title, c.description, c.content_type, c.category_id,
               array_agg(t.name) as tags
        FROM content c
        LEFT JOIN content_tags ct ON c.id = ct.content_id
        LEFT JOIN tags t ON ct.tag_id = t.id
        WHERE c.id = %s
        GROUP BY c.id, c.title, c.description, c.content_type, c.category_id
        """
        target_df = pd.read_sql(target_query, conn, params=[content_id])
        
        if target_df.empty:
            return []
        
        # Get all other content
        all_content_query = """
        SELECT c.id, c.title, c.description, c.content_type, c.category_id,
               array_agg(t.name) as tags
        FROM content c
        LEFT JOIN content_tags ct ON c.id = ct.content_id
        LEFT JOIN tags t ON ct.tag_id = t.id
        WHERE c.id != %s AND c.is_public = true
        GROUP BY c.id, c.title, c.description, c.content_type, c.category_id
        """
        all_content_df = pd.read_sql(all_content_query, conn, params=[content_id])
        
        # Combine target and all content for vectorization
        combined_df = pd.concat([target_df, all_content_df], ignore_index=True)
        
        # Create text features
        combined_df['text_features'] = combined_df['title'] + ' ' + combined_df['description'].fillna('')
        combined_df['text_features'] += ' ' + combined_df['tags'].apply(lambda x: ' '.join(x) if x else '')
        
        # Vectorize text
        tfidf_matrix = self.vectorizer.fit_transform(combined_df['text_features'])
        
        # Calculate similarities
        similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:])
        
        # Get top similar content
        similar_indices = np.argsort(similarities[0])[-limit:][::-1]
        
        results = []
        for idx in similar_indices:
            if similarities[0][idx] > 0.1:  # Minimum similarity threshold
                content = all_content_df.iloc[idx]
                results.append({
                    'content_id': content['id'],
                    'similarity_score': float(similarities[0][idx]),
                    'title': content['title'],
                    'content_type': content['content_type']
                })
        
        return results
    
    def get_personalized_recommendations(self, user_id: str, limit: int = 20) -> List[Dict]:
        """Get personalized recommendations for a user"""
        # Get user's interaction history
        user_interactions = self.get_user_interactions(user_id)
        
        if user_interactions.empty:
            # New user - return trending content
            return self.get_trending_content(limit).to_dict('records')
        
        # Get user preferences
        conn = self.get_db_connection()
        pref_query = """
        SELECT preferred_categories, preferred_tags, content_type_preferences
        FROM user_preferences WHERE user_id = %s
        """
        preferences = pd.read_sql(pref_query, conn, params=[user_id])
        
        # Build recommendation query based on user preferences
        where_conditions = ["c.is_public = true"]
        params = []
        
        if not preferences.empty:
            pref = preferences.iloc[0]
            if pref['preferred_categories']:
                categories = json.loads(pref['preferred_categories'])
                if categories:
                    placeholders = ','.join(['%s'] * len(categories))
                    where_conditions.append(f"c.category_id IN ({placeholders})")
                    params.extend(categories)
        
        # Get content with user's preferred tags
        if not user_interactions.empty:
            # Get tags from user's liked content
            user_tags = []
            for tags in user_interactions['tags']:
                if tags:
                    user_tags.extend(tags)
            
            if user_tags:
                # Get most common tags
                from collections import Counter
                common_tags = [tag for tag, count in Counter(user_tags).most_common(5)]
                
                tag_placeholders = ','.join(['%s'] * len(common_tags))
                tag_query = f"""
                AND c.id IN (
                    SELECT ct.content_id 
                    FROM content_tags ct 
                    JOIN tags t ON ct.tag_id = t.id 
                    WHERE t.name IN ({tag_placeholders})
                )
                """
                where_conditions.append(tag_query[4:])  # Remove 'AND ' prefix
                params.extend(common_tags)
        
        # Build final query
        query = f"""
        SELECT c.id, c.title, c.description, c.content_type, c.category_id,
               c.like_count, c.use_count, c.view_count, c.created_at,
               array_agg(t.name) as tags,
               (c.like_count * 0.4 + c.use_count * 0.6 + c.view_count * 0.1) as engagement_score
        FROM content c
        LEFT JOIN content_tags ct ON c.id = ct.content_id
        LEFT JOIN tags t ON ct.tag_id = t.id
        WHERE {' AND '.join(where_conditions)}
        GROUP BY c.id, c.title, c.description, c.content_type, c.category_id,
                 c.like_count, c.use_count, c.view_count, c.created_at
        ORDER BY engagement_score DESC
        LIMIT %s
        """
        params.append(limit)
        
        recommendations = pd.read_sql(query, conn, params=params)
        return recommendations.to_dict('records')
    
    def generate_template_suggestions(self, user_id: str, content_type: str) -> List[Dict]:
        """Generate AI-powered template suggestions"""
        # Get user's style preferences
        conn = self.get_db_connection()
        style_query = """
        SELECT style_preferences FROM user_preferences WHERE user_id = %s
        """
        style_prefs = pd.read_sql(style_query, conn, params=[user_id])
        
        # Get popular content of the same type
        popular_query = """
        SELECT c.id, c.title, c.description, c.file_url, c.thumbnail_url,
               array_agg(t.name) as tags,
               (c.like_count * 0.4 + c.use_count * 0.6) as popularity_score
        FROM content c
        LEFT JOIN content_tags ct ON c.id = ct.content_id
        LEFT JOIN tags t ON ct.tag_id = t.id
        WHERE c.content_type = %s AND c.is_public = true
        GROUP BY c.id, c.title, c.description, c.file_url, c.thumbnail_url,
                 c.like_count, c.use_count
        ORDER BY popularity_score DESC
        LIMIT 10
        """
        popular_content = pd.read_sql(popular_query, conn, params=[content_type])
        
        # Apply AI modifications based on user preferences
        suggestions = []
        for _, content in popular_content.iterrows():
            suggestion = {
                'content_id': content['id'],
                'title': content['title'],
                'description': content['description'],
                'file_url': content['file_url'],
                'thumbnail_url': content['thumbnail_url'],
                'tags': content['tags'],
                'modifications': self._suggest_modifications(content, style_prefs)
            }
            suggestions.append(suggestion)
        
        return suggestions
    
    def _suggest_modifications(self, content: pd.Series, style_prefs: pd.DataFrame) -> Dict:
        """Suggest modifications based on content and user preferences"""
        modifications = {
            'color_scheme': 'Keep original',
            'text_style': 'Keep original',
            'layout': 'Keep original',
            'elements': []
        }
        
        # Simple AI logic for modifications
        if not style_prefs.empty:
            prefs = json.loads(style_prefs.iloc[0]['style_preferences'])
            
            # Suggest color modifications
            if 'preferred_colors' in prefs:
                modifications['color_scheme'] = f"Consider using {prefs['preferred_colors']}"
            
            # Suggest text modifications
            if 'text_style' in prefs:
                modifications['text_style'] = f"Try {prefs['text_style']} font style"
        
        return modifications
    
    def update_user_preferences(self, user_id: str, interactions: List[Dict]):
        """Update user preferences based on new interactions"""
        conn = self.get_db_connection()
        cursor = conn.cursor()
        
        # Analyze interactions to update preferences
        categories = []
        tags = []
        content_types = {}
        
        for interaction in interactions:
            if 'category_id' in interaction:
                categories.append(interaction['category_id'])
            if 'tags' in interaction:
                tags.extend(interaction['tags'])
            if 'content_type' in interaction:
                content_type = interaction['content_type']
                content_types[content_type] = content_types.get(content_type, 0) + 1
        
        # Calculate preferences
        preferred_categories = list(set(categories))
        preferred_tags = list(set(tags))
        
        # Normalize content type preferences
        total_interactions = sum(content_types.values())
        content_type_preferences = {
            content_type: count / total_interactions 
            for content_type, count in content_types.items()
        }
        
        # Update or insert preferences
        upsert_query = """
        INSERT INTO user_preferences (user_id, preferred_categories, preferred_tags, content_type_preferences)
        VALUES (%s, %s, %s, %s)
        ON CONFLICT (user_id) 
        DO UPDATE SET 
            preferred_categories = EXCLUDED.preferred_categories,
            preferred_tags = EXCLUDED.preferred_tags,
            content_type_preferences = EXCLUDED.content_type_preferences,
            updated_at = CURRENT_TIMESTAMP
        """
        
        cursor.execute(upsert_query, [
            user_id,
            json.dumps(preferred_categories),
            json.dumps(preferred_tags),
            json.dumps(content_type_preferences)
        ])
        
        conn.commit()
        cursor.close()
        conn.close()

# Usage example
if __name__ == "__main__":
    db_config = {
        'host': 'localhost',
        'database': 'desynest',
        'user': 'your_username',
        'password': 'your_password'
    }
    
    engine = DesynestRecommendationEngine(db_config)
    
    # Get personalized recommendations for a user
    recommendations = engine.get_personalized_recommendations('user_id_here', 10)
    print("Personalized recommendations:", recommendations)
    
    # Get similar content
    similar = engine.get_similar_content('content_id_here', 5)
    print("Similar content:", similar)

