/**
 * BARREL EXPORTS
 * 
 * Simplifies imports across the app
 */

// UI Components
export { SwipeToConfirm } from './ui/SwipeToConfirm';

// Authentication Components
export { EmbeddedWalletAuth } from './auth/EmbeddedWalletAuth';
export { WalletExport } from './auth/WalletExport';

// Onramp Components
export { ApplePayWidget } from './onramp/ApplePayWidget';
export { OnrampForm } from './onramp/OnrampForm';

// Hooks
export { useEmbeddedWallet } from '../hooks/useEmbeddedWallet';
export { useOnramp } from '../hooks/useOnramp';

// Utils
export { createApplePayOrder } from '../utils/createApplePayOrder';
export { fetchBuyOptions } from '../utils/fetchBuyOptions';
export { fetchTransactionHistory } from '../utils/fetchTransactionHistory';

// Types
export type { OnrampFormData } from './onramp/OnrampForm';
