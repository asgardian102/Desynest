# Desynest - Creative Discovery Platform

A Pinterest-meets-TikTok creative platform where users can discover, customize, and share templates for social media content.

## 🚀 Features

- **Beats**: Vertical scrolling feed of short-form content (videos, images, text)
- **Templates**: Discover and use creative templates
- **Nests**: Personal profile and project organization
- **AI Recommendations**: Personalized content suggestions
- **Template Generation**: AI-powered template creation
- **Real-time Interactions**: Like, use, and share content

## 🛠 Tech Stack

### Frontend
- **Flutter** - Cross-platform mobile app
- **Riverpod** - State management
- **GoRouter** - Navigation
- **Video Player** - Video content playback

### Backend
- **Node.js/Express** - API server
- **PostgreSQL** - Database
- **Cloudinary** - Media storage and processing
- **JWT** - Authentication

### AI/ML
- **Python** - AI recommendation engine
- **scikit-learn** - Machine learning algorithms
- **TF-IDF** - Content similarity

## 📁 Project Structure

```
desynest/
├── lib/                          # Flutter app
│   ├── core/                     # Core functionality
│   │   ├── theme/               # App theming
│   │   ├── router/              # Navigation
│   │   └── providers/           # State management
│   ├── features/                # Feature modules
│   │   ├── auth/               # Authentication
│   │   ├── home/               # Home screen
│   │   ├── beats/              # Content feed
│   │   ├── templates/          # Template discovery
│   │   ├── create/             # Content creation
│   │   ├── nests/              # User profile
│   │   └── profile/            # User settings
│   └── main.dart               # App entry point
├── backend/                     # Node.js API
│   ├── src/
│   │   ├── routes/             # API endpoints
│   │   ├── middleware/         # Auth & validation
│   │   └── database/           # DB connection
│   └── package.json
├── ai/                         # Python AI service
│   ├── ai_recommendation_system.py
│   └── requirements.txt
└── database_schema.sql         # Database schema
```

## 🚀 Quick Start

### Prerequisites
- Flutter SDK (3.0+)
- Node.js (16+)
- PostgreSQL (12+)
- Python (3.8+)

### 1. Database Setup

```bash
# Create PostgreSQL database
createdb desynest

# Run schema
psql desynest < database_schema.sql
```

### 2. Backend Setup

```bash
cd backend
npm install

# Copy environment file
cp env.example .env

# Edit .env with your database credentials
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=desynest
# DB_USER=postgres
# DB_PASSWORD=your_password
# JWT_SECRET=your_jwt_secret
# CLOUDINARY_CLOUD_NAME=your_cloud_name
# CLOUDINARY_API_KEY=your_api_key
# CLOUDINARY_API_SECRET=your_api_secret

# Start server
npm run dev
```

### 3. AI Service Setup

```bash
# Install Python dependencies
pip install -r ai/requirements.txt

# Start AI service
python ai/ai_recommendation_system.py
```

### 4. Flutter App Setup

```bash
# Install Flutter dependencies
flutter pub get

# Generate code (if using freezed)
flutter packages pub run build_runner build

# Run app
flutter run
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=desynest
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_super_secret_jwt_key

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Server
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

#### Flutter (lib/core/config/api_config.dart)
```dart
class ApiConfig {
  static const String baseUrl = 'http://localhost:3000/api';
  static const String aiServiceUrl = 'http://localhost:8000';
}
```

## 📱 App Screens

### 1. Splash Screen
- App logo and branding
- Loading animation
- Auth state check

### 2. Sign In
- Google OAuth
- Email/password login
- Form validation

### 3. Home/Beats
- Vertical scrolling feed
- Video/image content
- Like, use, share actions
- Search and filters

### 4. Templates
- Template discovery
- Category filters
- Template preview
- Use as template

### 5. Create
- Content creation tools
- Template customization
- Upload media
- Publish content

### 6. Nests/Profile
- User dashboard
- Content statistics
- Project organization
- Profile management

## 🤖 AI Features

### Recommendation Engine
- **Personalized**: Based on user interactions and preferences
- **Trending**: Popular content from the last 7 days
- **Similar**: Content similar to a selected item

### Template Generation
- AI-powered template suggestions
- Style-based modifications
- Content type optimization

### Content Insights
- Performance metrics
- Engagement analysis
- Trending indicators

## 🗄 Database Schema

### Core Tables
- `users` - User accounts and profiles
- `content` - Videos, images, and text templates
- `categories` - Content categorization
- `tags` - Content tagging system
- `nests` - User collections/projects
- `user_interactions` - Likes, uses, views

### AI Tables
- `ai_recommendations` - Recommendation tracking
- `user_preferences` - User preference learning

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- File upload validation
- CORS configuration

## 📊 Performance

- Image/video optimization with Cloudinary
- Database indexing for fast queries
- Caching for frequently accessed data
- Lazy loading for content feeds

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Flutter tests
flutter test
```

## 🚀 Deployment

### Backend (Railway/Heroku)
```bash
# Set environment variables
# Deploy to platform
```

### Flutter (Google Play/App Store)
```bash
# Build release
flutter build apk --release
flutter build ios --release
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For support, email support@desynest.com or create an issue on GitHub.

---

**Desynest** - Discover, design, and share your creative content! ✨

