import { useCallback, useState } from "react";
import { OnrampFormData } from "../components/onramp/OnrampForm";
import { createApplePayOrder } from "../utils/createApplePayOrder";
import { fetchBuyOptions } from "../utils/fetchBuyOptions";
import { setCurrentPartnerUserRef } from "../utils/sharedState";

/**
 * Custom hook that manages all onramp-related state and API calls
 * Handles: order creation, Apple Pay flow, dynamic options, transaction status
 */
export function useOnramp() {
  // These states from index.tsx:
  const [applePayVisible, setApplePayVisible] = useState(false);
  const [hostedUrl, setHostedUrl] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<'pending' | 'success' | 'error' | null>(null);
  const [options, setOptions] = useState<any>(null);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

/**
   * API Data Format Mapping
   * Coinbase API uses different formats for display vs. submission:
   * - Display: asset.name ("USD Coin") + network.display_name ("Base") 
   * - API Submission: asset.symbol ("USDC") + network.name ("base")
   * 
   * Helper functions handle this mapping:
   * - getAssetSymbolFromName(): "USD Coin" → "USDC" 
   * - getNetworkNameFromDisplayName(): "Base" → "base"
   */
const getAssetSymbolFromName = useCallback((assetName: string) => {
  if (!options?.purchase_currencies) return assetName;
  const asset = options.purchase_currencies.find((a: any) => a.name === assetName);
  return asset?.symbol || assetName;
}, [options]);

const getNetworkNameFromDisplayName = useCallback((displayName: string) => {
  if (!options?.purchase_currencies) return displayName;
  
  for (const asset of options.purchase_currencies) {
    const network = asset.networks.find((n: any) => n.display_name === displayName);
    if (network) return network.name;
  }
  return displayName;
}, [options]);

  /**
   * Creates an onramp order and triggers Apple Pay flow
   * Flow: Form validation → API call → WebView → Apple Pay → Transaction tracking
   */
  const createOrder = useCallback(async (formData: OnrampFormData & { 
    email?: string; 
    phoneNumber?: string; 
    phoneNumberVerifiedAt?: string;
  }) => {
    try {
      setIsProcessingPayment(true); // Start loading
      
      // Validate required Apple Pay Onramp API fields
      if (!formData.email) {
        throw new Error('Email is required for Apple Pay onramp. Please ensure you are signed in with embedded wallet.');
      }
      
      // For sandbox mode, we can use demo phone numbers per API docs
      if (!formData.sandbox && !formData.phoneNumber) {
        throw new Error('Phone number verification is required for production Apple Pay onramp.');
      }
      
      // Generate unique user reference for transaction tracking
      const partnerUserRef = `${formData.sandbox ? "sandbox-" : ""}user-${formData.address}`;      
      setCurrentPartnerUserRef(partnerUserRef);

      // Use sandbox-appropriate data
      const sandboxPhoneNumber = '+12345678901'; // Valid US format for sandbox
      const phoneNumber = formData.sandbox ? sandboxPhoneNumber : formData.phoneNumber;
      
      console.log('[Onramp] Creating order with user data:', {
        email: formData.email,
        phoneNumber: phoneNumber,
        address: formData.address,
        amount: formData.amount,
        sandbox: formData.sandbox
      });

      // Map form values to API format (display names → API values)
      // Order creation: API call to Coinbase
      const result = await createApplePayOrder({
        paymentAmount: formData.amount,
        paymentCurrency: "USD",
        purchaseCurrency: getAssetSymbolFromName(formData.asset),
        paymentMethod: "GUEST_CHECKOUT_APPLE_PAY",
        destinationNetwork: getNetworkNameFromDisplayName(formData.network),
        destinationAddress: formData.address,
        email: formData.email,
        phoneNumber: phoneNumber,
        phoneNumberVerifiedAt: formData.phoneNumberVerifiedAt || new Date().toISOString(),
        partnerUserRef: partnerUserRef,
        agreementAcceptedAt: new Date().toISOString()
      });

      // Handle successful response (maybe navigate to next screen, show success, etc.)
      console.log('Success:', result);

      // Extract hosted URL and show WebView
      if (result.hostedUrl) {
        setHostedUrl(result.hostedUrl);
        setApplePayVisible(true);
      } else {
        throw new Error('No payment URL received');
      }
      
    
    } catch (error) {
      console.error('API Error:', error);
      setIsProcessingPayment(false);
      throw error;
    }
  }, [getAssetSymbolFromName, getNetworkNameFromDisplayName]);

  const closeApplePay = useCallback(() => {
    setApplePayVisible(false);
    setHostedUrl('');
    setIsProcessingPayment(false);
    setTransactionStatus(null);
  }, []);

  /**
   * Fetches available assets/networks from Coinbase API
   * Used to populate form dropdowns dynamically
   */
  const fetchOptions = useCallback(async () => {
    try {
      setIsLoadingOptions(true);
      const result = await fetchBuyOptions({ 
        country: 'US', 
        subdivision: 'CA' 
      });
      setOptions(result); // Stores: { purchase_currencies: [...], payment_currencies: [...] }
    
    } catch (error) {
      console.error('Failed to fetch options:', error);
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  // Helper functions that use the stored options
  const getAvailableNetworks = useCallback((selectedAsset?: string) => {
    if (!options?.purchase_currencies) return [
      { name: "ethereum", display_name: "Ethereum", icon_url: null },
      { name: "base", display_name: "Base", icon_url: null }
    ];
    
    if (!selectedAsset) {
      const allNetworks = options.purchase_currencies.flatMap((asset: any) => asset.networks);
      return [...new Map(allNetworks.map((net: any) => [net.name, net])).values()]; // Dedupe by name
    }
    
    const asset = options.purchase_currencies.find((a: any) => a.name === selectedAsset);
    return asset?.networks || [];
  }, [options]);

  const getAvailableAssets = useCallback((selectedNetwork?: string) => {
    if (!options?.purchase_currencies) return [
      { name: "USDC", symbol: "USDC", icon_url: null },
      { name: "ETH", symbol: "ETH", icon_url: null }
    ];
    
    if (!selectedNetwork) {
      return options.purchase_currencies; // Return full objects with icon_url
    }
    
    return options.purchase_currencies.filter((asset: any) => 
      asset.networks.some((network: any) => network.display_name === selectedNetwork)
    );
  }, [options]);

  
  return {
    // State
    applePayVisible,
    hostedUrl,
    isProcessingPayment,
    transactionStatus,
    options,
    isLoadingOptions,
    
    // Actions
    createOrder,
    closeApplePay,
    fetchOptions,
    getAvailableNetworks,
    getAvailableAssets,
    setTransactionStatus,
    setIsProcessingPayment,
  };
}