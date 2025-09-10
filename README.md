# 🚀 Onramp V2 Mobile Demo

A complete React Native demo showcasing **real Coinbase Developer Platform (CDP) embedded wallet authentication** with **Apple Pay onramp integration**. This app demonstrates the full crypto purchase flow from wallet creation to transaction completion.

## ✨ Features

- 🔐 **Real CDP Embedded Wallet Authentication** with email verification codes
- 💳 **Apple Pay Onramp Integration** for seamless crypto purchases  
- 📱 **Native Mobile Experience** optimized for iOS/Android
- 🌐 **Multi-network Support** (Base, Ethereum, Polygon, etc.)
- 💰 **Multiple Assets** (USDC, ETH, BTC, SOL, etc.)
- 🧪 **Sandbox Mode** for safe testing without real transactions
- 📊 **Transaction History** tracking
- 🔑 **Wallet Export** functionality

## 🏗️ Architecture

```mermaid
flowchart TD
    %% User Journey
    User([👤 User]) --> MobileApp[📱 React Native App]
    
    %% Authentication Flow
    MobileApp --> AuthUI[🔐 Email Authentication]
    AuthUI -->|Email + OTP| CDPHooks[CDP React Hooks]
    CDPHooks -->|Verified| Wallet[💳 Embedded Wallet Created]
    Wallet --> Dashboard[📊 Onramp Dashboard]
    
    %% Purchase Flow
    Dashboard --> OnrampForm[📝 Purchase Form]
    OnrampForm -->|Form Data| Server[🖥️ Express Proxy Server]
    Server -->|JWT + API Call| OnrampAPI[🌐 Coinbase Onramp V2 API]
    OnrampAPI -->|Payment Link| ApplePayWidget[🍎 Apple Pay WebView]
    ApplePayWidget -->|User Payment| ApplePayAPI[💳 Apple Pay Processing]
    ApplePayAPI -->|Success| CryptoDelivery[✅ Crypto → Wallet]
    
    %% Technical Details
    CDPHooks -.->|useSignInWithEmail<br/>useVerifyEmailOTP<br/>useCurrentUser| EmbeddedWalletAPI[Embedded Wallet API]
    Server -.->|JWT Authentication<br/>CORS Handling| APIAuth[API Authentication Layer]
    
    %% Data Flow
    OnrampForm -.->|Real Email<br/>Demo Phone<br/>Wallet Address| Server
    ApplePayWidget -.->|Transaction Status<br/>Success/Error Events| MobileApp
    
    %% Styling
    classDef userFlow fill:#e3f2fd,stroke:#1976d2,stroke-width:2px,color:#000
    classDef techFlow fill:#f3e5f5,stroke:#7b1fa2,stroke-width:1px,color:#000
    classDef cdpFlow fill:#e8f5e8,stroke:#388e3c,stroke-width:2px,color:#000
    classDef paymentFlow fill:#fff3e0,stroke:#f57c00,stroke-width:2px,color:#000
    
    class User,MobileApp,AuthUI,Dashboard,OnrampForm userFlow
    class CDPHooks,Server,APIAuth,EmbeddedWalletAPI techFlow
    class Wallet,OnrampAPI,CryptoDelivery cdpFlow
    class ApplePayWidget,ApplePayAPI paymentFlow
```

### 🔄 **Complete Flow Breakdown:**

#### **Authentication Phase:**
1. **👤 User opens app** → React Native interface loads
2. **🔐 Email authentication** → User enters email, receives OTP
3. **🔗 CDP Hooks** → `useSignInWithEmail` + `useVerifyEmailOTP` 
4. **💳 Embedded wallet created** → Smart Account generated automatically

#### **Purchase Phase:**
5. **📊 Dashboard appears** → User sees onramp form
6. **📝 Form submission** → Amount, asset, network, wallet address
7. **🖥️ Proxy server** → Generates JWT, calls Coinbase Onramp V2 API
8. **🌐 Payment link** → Coinbase returns Apple Pay URL

#### **Payment Phase:**
9. **🍎 Apple Pay WebView** → Native Apple Pay interface
10. **💳 User completes payment** → Sandbox or real transaction
11. **✅ Crypto delivered** → Funds sent to embedded wallet address
12. **📱 Status updates** → Real-time transaction notifications

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+** and npm
- **iOS Simulator** or **Android Emulator**
- **Expo Go** app (for testing on physical device)
- **Coinbase Developer Platform account** ([Sign up here](https://portal.cdp.coinbase.com))

### 1. Clone and Setup

```bash
git clone <your-repo>
cd onramp-v2-mobile-demo
npm install
```

### 2. Configure CDP Credentials

1. **Get your CDP API keys** from [CDP Portal](https://portal.cdp.coinbase.com)
2. **Configure server environment:**

```bash
cd server
cp .env.example .env.local
```

Add your credentials to `server/.env.local`:
```env
CDP_API_KEY_ID=your_api_key_id
CDP_API_KEY_SECRET=your_api_key_secret
```

3. **Configure mobile app environment:**

Create `.env.local` in the root directory:
```env
EXPO_PUBLIC_CDP_PROJECT_ID=your_project_id
EXPO_PUBLIC_CDP_BASE_PATH=https://api.cdp.coinbase.com
EXPO_PUBLIC_CDP_CREATE_ACCOUNT_TYPE=single
EXPO_PUBLIC_CDP_USE_MOCK=false
```

### 3. Configure Network Connection

1. **Get your local IP address:**
```bash
# macOS/Linux
ipconfig getifaddr en0
# or
ifconfig | grep "inet " | grep -v 127.0.0.1
```

2. **Update BASE_URL** in `/constants/BASE_URL.ts`:
```typescript
export const BASE_URL = "http://YOUR_IP_ADDRESS:3000";
```

### 4. Start the Application

1. **Start the backend server:**
```bash
cd server
npm install
npm run dev
```

2. **Start the mobile app:**
```bash
# In root directory
npm install
npx expo start
```

3. **Open the app:**
   - **iOS Simulator**: Press `i`
   - **Android Emulator**: Press `a` 
   - **Physical Device**: Scan QR code with Expo Go

## 📱 How to Use

### Authentication Flow
1. **Enter your email** in the sign-in form
2. **Check your email** for the verification code
3. **Enter the 6-digit code** to authenticate
4. **Wallet automatically created** and connected

### Onramp Flow  
1. **Enter amount** (minimum $2.00 for Apple Pay)
2. **Select network** (Base, Ethereum, etc.)
3. **Select asset** (USDC, ETH, etc.)
4. **Verify wallet address** (auto-populated)
5. **Choose Apple Pay** as payment method
6. **Enable sandbox mode** for testing
7. **Swipe to Deposit** to initiate transaction
8. **Complete Apple Pay** in the popup

## 🔧 Technical Details

### Embedded Wallet Integration

The app uses **real CDP embedded wallet authentication** with:
- **Email verification codes** sent to real email addresses
- **Smart Account creation** for gasless transactions
- **Cross-device wallet access** (up to 5 devices)
- **Secure key management** by Coinbase infrastructure

### Apple Pay Onramp Integration

- **V2 Onramp API** for fastest onramp experience
- **Native Apple Pay** integration within the app
- **Sandbox testing** with fake transactions
- **Real-time transaction status** updates
- **WebView-based** payment flow

### Architecture Components

#### Frontend (React Native + Expo)
- **CDP React Hooks** for embedded wallet operations
- **Custom proxy server** for API authentication
- **WebView integration** for Apple Pay
- **Real-time state management** for transaction flow

#### Backend (Express Server)
- **JWT authentication** for CDP API calls
- **CORS handling** for mobile app requests
- **API proxy** to avoid client-side secrets
- **Error handling** and logging

## 🔐 Security Features

- **Client-side authentication** with CDP embedded wallets
- **Server-side API secrets** never exposed to client
- **JWT token generation** on backend only
- **Secure wallet key management** by Coinbase
- **Phone number verification** for production onramp

## 🧪 Testing

### Sandbox Mode
- **Fake transactions** that never charge real money
- **All Apple Pay flows** work without real payment
- **Test all features** safely
- **Prefix user IDs** with "sandbox-" automatically

### Production Mode  
- **Real transactions** with actual payment processing
- **Phone number verification** required (every 60 days)
- **KYC compliance** handled by Coinbase
- **Real crypto delivery** to wallet addresses

## 🚨 Known Limitations

### React Native Compatibility
- **Metro bundler issues** with some CDP packages resolved
- **useEvmAddress hook** compatibility improved with `useCurrentUser` fallback
- **Package exports** configuration in `metro.config.js`

### Apple Pay Requirements
- **iOS only** - Apple Pay links only work in iOS apps
- **US users only** - Geographic restriction
- **Minimum $2.00** - Apple Pay transaction minimum
- **User gesture required** - Apple Pay must be triggered by user tap

## 📂 Project Structure

```
onramp-v2-mobile-demo/
├── app/                          # Expo Router pages
│   ├── index.tsx                # Main onramp page
│   ├── history.tsx              # Transaction history
│   └── _layout.tsx              # App layout with CDP provider
├── components/
│   ├── auth/                    # Authentication components
│   │   ├── EmbeddedWalletAuth.tsx   # Email authentication UI
│   │   └── WalletExport.tsx         # Wallet export functionality
│   ├── onramp/                  # Onramp components
│   │   ├── OnrampForm.tsx           # Main purchase form
│   │   └── ApplePayWidget.tsx       # Apple Pay integration
│   └── ui/                      # UI components
│       ├── SwipeToConfirm.tsx       # Swipe gesture confirmation
│       └── CoinbaseAlerts.tsx       # Success/error alerts
├── hooks/                       # Custom React hooks
│   ├── useEmbeddedWallet.ts         # Embedded wallet management
│   └── useOnramp.ts                 # Onramp API integration
├── utils/                       # API utilities
│   ├── createApplePayOrder.ts       # Apple Pay order creation
│   ├── fetchBuyOptions.ts           # Available options API
│   └── fetchTransactionHistory.ts   # Transaction history API
├── server/                      # Express backend
│   └── src/index.ts                 # Proxy server with JWT auth
└── constants/                   # Configuration
    ├── config.ts                    # CDP configuration
    └── BASE_URL.ts                  # Server URL configuration
```

## 🔗 API Endpoints Used

- **Embedded Wallet Authentication**: `api.cdp.coinbase.com/platform/v1/wallets/auth/*`
- **Onramp V2 Orders**: `api.cdp.coinbase.com/onramp/v2/onramp/orders`
- **Buy Options**: `api.developer.coinbase.com/onramp/v1/buy/options`
- **Transaction History**: `api.developer.coinbase.com/onramp/v1/transactions`

## 🛠️ Development

### Adding New Features
- **New payment methods**: Extend `OnrampForm.tsx` and API calls
- **Additional networks**: Update options fetching and validation
- **Enhanced UX**: Modify components in `/components` directory
- **API integration**: Add utilities in `/utils` directory

### Debugging
- **Console logs**: Comprehensive logging throughout the app
- **Error handling**: Specific error messages for common issues
- **State inspection**: Debug hooks and component states
- **Network monitoring**: API request/response logging

## 📚 Resources

- [Coinbase Developer Platform](https://docs.cdp.coinbase.com)
- [Embedded Wallets Guide](https://docs.cdp.coinbase.com/embedded-wallets/welcome)
- [Apple Pay Onramp API](https://docs.cdp.coinbase.com/onramp-&-offramp/onramp-apis/apple-pay-onramp-api)
- [React Native CDP SDK](https://docs.cdp.coinbase.com/embedded-wallets/react-native/quickstart)

## 🤝 Support

For issues with:
- **CDP Integration**: [CDP Documentation](https://docs.cdp.coinbase.com)
- **React Native**: [Expo Documentation](https://docs.expo.dev)
- **Apple Pay**: [Apple Pay Web Documentation](https://developer.apple.com/apple-pay/web/)

---

**Built with ❤️ using Coinbase Developer Platform**