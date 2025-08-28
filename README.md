# SME Business Management Mobile App

A comprehensive mobile business management solution built with React Native and Expo, designed for Small Medium Enterprises to streamline invoicing, quotations, inventory, and customer relationship management.

## 🚀 Features

### Current Implementation (v1.0)
- **Welcome Screen** - Onboarding with app logo and introduction
- **Authentication** - Real user authentication with Supabase
- **Dashboard** - Business overview with balance cards, stats, and recent activity
- **Profile Management** - User profile with settings and dark mode toggle
- **Business Screens** - Complete CRUD functionality for:
  - 📄 **Invoices** - Create, track, and manage invoices
  - 💰 **Quotations** - Generate quotes and convert to invoices
  - 📦 **Items** - Product/service catalog with inventory
  - 👥 **Customers** - CRM with contact management
  - 🏢 **Suppliers** - Vendor relationship management
- **Theme System** - Complete design system with light/dark mode support
- **Backend Integration** - Supabase authentication and database

### Planned Features (Future Releases)
- PDF generation for invoices/quotes
- Email/SMS integration for sending documents
- Payment gateway integration
- Advanced reporting and analytics
- Multi-currency support
- Team collaboration features

## 🛠 Tech Stack

- **Frontend**: React Native with Expo SDK 53
- **Backend**: Supabase (PostgreSQL database + Authentication)
- **Navigation**: React Navigation 6
- **UI Components**: Custom components following design system
- **Icons**: Expo Vector Icons (Ionicons)
- **State Management**: React Context API
- **Styling**: StyleSheet with comprehensive theme system

## 📱 Design System

The app implements a comprehensive design system with:

- **Color Palette**: Green-based theme with primary (#4CAF50), secondary, and status colors
- **Typography**: SF Pro Display/Text with structured font sizes and weights
- **Spacing**: Consistent spacing scale (4px to 48px)
- **Components**: Reusable components (Button, Input, Cards, etc.)
- **Themes**: Light and dark mode support
- **Shadows**: Elevation system for depth

## 🗄️ Database Schema

### Core Tables:
- **profiles** - User profile information
- **customers** - Customer relationship management
- **suppliers** - Vendor management
- **items** - Product/service catalog
- **invoices** - Invoice management with line items
- **quotations** - Quote management with conversion to invoices
- **purchase_orders** - Supplier order management

### Security:
- **Row Level Security (RLS)** - Users can only access their own data
- **Authentication** - Supabase Auth with email verification
- **Data Isolation** - Complete multi-tenant architecture

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or later)
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS development)
- Android Studio (for Android development)
- Supabase account (for backend)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd sme-business-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Supabase**
   - Create a new Supabase project
   - Run the SQL schema from `src/services/database.sql`
   - Update credentials in `src/config/supabase.js`

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Run on specific platforms**
   ```bash
   # iOS
   npm run ios
   
   # Android
   npm run android
   
   # Web
   npm run web
   ```

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Button.js
│   └── Input.js
├── config/             # Configuration files
│   └── supabase.js
├── context/            # React Context providers
│   ├── ThemeContext.js
│   └── AuthContext.js
├── navigation/         # Navigation configuration
│   └── MainTabNavigator.js
├── screens/           # Screen components
│   ├── WelcomeScreen.js
│   ├── LoginScreen.js
│   ├── SignupScreen.js
│   ├── DashboardScreen.js
│   ├── InvoicesScreen.js
│   ├── QuotationsScreen.js
│   ├── ItemsScreen.js
│   ├── CustomersScreen.js
│   ├── SuppliersScreen.js
│   └── ProfileScreen.js
├── services/          # Data services and API calls
│   ├── dataServices.js
│   └── database.sql
└── theme/             # Design system tokens
    ├── colors.js
    ├── typography.js
    └── spacing.js
```

## 🔐 Authentication Flow

1. **Welcome Screen** → Introduction and "Let's Go" CTA
2. **Signup/Login** → Real authentication with Supabase
3. **Email Verification** → Users must verify email before access
4. **Dashboard Access** → Full app functionality after authentication
5. **Session Management** → Persistent login with automatic token refresh

## 🎨 Theme System Usage

The app uses a centralized theme system accessible via React Context:

```javascript
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const MyComponent = () => {
  const { colors, typography, spacing, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  
  return (
    <View style={{ backgroundColor: colors.background.primary }}>
      <Text style={{ 
        color: colors.text.primary,
        fontSize: typography.fontSize.lg 
      }}>
        Hello {user?.email}
      </Text>
    </View>
  );
};
```

## 🔧 Configuration

### Supabase Setup
1. Create a new Supabase project
2. Run the SQL schema from `src/services/database.sql` in the SQL editor
3. Update `src/config/supabase.js` with your project URL and anon key
4. Enable Row Level Security (RLS) policies

### App Configuration (app.json)
- App name, version, and metadata
- Platform-specific settings
- Splash screen and icon configuration

## 📋 API Services

### Data Services Available:
- `customersService` - CRUD operations for customers
- `suppliersService` - CRUD operations for suppliers  
- `itemsService` - CRUD operations for items/products
- `invoicesService` - Invoice management with line items
- `quotationsService` - Quote management with invoice conversion
- `profileService` - User profile management

### Usage Example:
```javascript
import { customersService } from '../services/dataServices';

// Create a new customer
const { data, error } = await customersService.create({
  name: 'John Doe',
  email: 'john@example.com',
  company: 'Acme Corp'
});
```

## 🎯 Key Features

### Business Management
- **Invoice Lifecycle**: Draft → Sent → Paid/Overdue
- **Quote to Invoice**: Seamless conversion workflow
- **Inventory Tracking**: Stock levels and categories
- **Customer CRM**: Contact management and transaction history
- **Supplier Management**: Vendor relationships and payments

### User Experience
- **Mobile-First Design**: Optimized for mobile usage
- **Dark Mode Support**: System-wide theme switching
- **Real-time Data**: Live updates from Supabase
- **Offline Capability**: Cached data for offline viewing
- **Form Validation**: Client-side validation with error handling

## 🌙 Dark Mode

The app supports automatic dark mode switching:
- Toggle available in Profile screen
- Persistent theme preference
- Smooth transitions between themes
- Complete color palette adaptation

## 📱 Responsive Design

- Mobile-first approach with tablet support
- Safe area handling for modern devices
- Keyboard avoidance for form inputs
- Optimized touch targets (minimum 44px)
- Adaptive navigation for different screen sizes

## 🔒 Security Features

- **Row Level Security**: Database-level access control
- **Authentication**: Email/password with verification
- **Session Management**: Secure token handling
- **Data Isolation**: Multi-tenant architecture
- **Input Validation**: Client and server-side validation

## 🚧 Development Status

**Completed:**
- ✅ Project setup and configuration
- ✅ Design system implementation
- ✅ Authentication with Supabase
- ✅ All core business screens
- ✅ Database schema and RLS policies
- ✅ CRUD operations for all entities
- ✅ Navigation structure
- ✅ Theme system with dark mode
- ✅ Real-time data integration

**In Progress:**
- 🔄 PDF generation for invoices
- 🔄 Email/SMS integration
- 🔄 Payment gateway integration

**Planned:**
- 📋 Advanced reporting and analytics
- 📋 Multi-currency support
- 📋 Team collaboration features
- 📋 API for third-party integrations
- 📋 Mobile app store deployment

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and questions:
- Email: support@smeapp.com
- Documentation: [Supabase Docs](https://supabase.com/docs)
- Issues: [GitHub Issues]

---

**Note**: This is a production-ready SME business management application with full backend integration, authentication, and database functionality. The app includes all core features needed for small to medium business operations with a focus on mobile-first design and user experience. 