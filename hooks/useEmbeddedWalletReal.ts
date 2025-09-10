import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { BASE_URL } from '../constants/BASE_URL';

/**
 * Real CDP embedded wallet implementation
 * Makes direct API calls to CDP embedded wallet endpoints via server proxy
 * Avoids the React package compatibility issues while using real CDP APIs
 */
export function useEmbeddedWallet() {
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [authStep, setAuthStep] = useState<'email' | 'verification' | 'authenticated'>('email');
  const [address, setAddress] = useState('');
  const [user, setUser] = useState<any>(null);
  
  // Loading states
  const [signingIn, setSigningIn] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);
  const [userLoading, setUserLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sendingTx, setSendingTx] = useState(false);

  // Error states
  const [signInError, setSignInError] = useState<any>(null);
  const [exportError, setExportError] = useState<any>(null);
  const [txError, setTxError] = useState<any>(null);

  // Authentication states
  const isAuthenticated = !!user && !!address;
  const isConnecting = signingIn || addressLoading || userLoading;

  // Session persistence constants
  const SESSION_KEY = 'cdp_embedded_wallet_session';

  /**
   * Save session to AsyncStorage
   */
  const saveSession = useCallback(async (sessionData: { email: string; address: string; user: any }) => {
    try {
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({
        ...sessionData,
        timestamp: Date.now(),
      }));
    } catch (error) {
      console.error('Error saving session:', error);
    }
  }, []);

  /**
   * Load session from AsyncStorage
   */
  const loadSession = useCallback(async () => {
    try {
      const sessionString = await AsyncStorage.getItem(SESSION_KEY);
      if (sessionString) {
        const session = JSON.parse(sessionString);
        // Check if session is not too old (24 hours)
        const isExpired = Date.now() - session.timestamp > 24 * 60 * 60 * 1000;
        if (!isExpired && session.email && session.address && session.user) {
          return session;
        }
      }
    } catch (error) {
      console.error('Error loading session:', error);
    }
    return null;
  }, []);

  /**
   * Clear saved session
   */
  const clearSession = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(SESSION_KEY);
    } catch (error) {
      console.error('Error clearing session:', error);
    }
  }, []);

  /**
   * Make API call through server proxy
   */
  const makeAPICall = async (url: string, method: 'GET' | 'POST' = 'POST', body?: any) => {
    const response = await fetch(`${BASE_URL}/server/api`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        method,
        body,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  };

  /**
   * Force clear CDP session (without updating local state)
   */
  const clearCDPSession = useCallback(async () => {
    try {
      await makeAPICall(
        'https://api.developer.coinbase.com/platform/v1/wallets/auth/logout',
        'POST',
        {
          project_id: 'a353ad87-5af2-4bc7-af5b-884e6aabf088',
        }
      );
      console.log('[CDP Real] CDP session cleared');
    } catch (error) {
      console.error('Error clearing CDP session:', error);
      // Don't throw - we want to continue even if logout fails
    }
  }, []);

  /**
   * Step 1: Request email verification code (Real CDP API)
   */
  const requestVerification = useCallback(async (emailAddress: string) => {
    if (!emailAddress || signingIn) return;

    try {
      setSigningIn(true);
      setSignInError(null);
      setEmail(emailAddress);
      
      // ALWAYS clear session first to prevent "already authenticated" errors
      console.log('[CDP Real] Clearing any existing sessions before verification request...');
      await clearCDPSession();
      await clearSession();
      
      // Reset local state to ensure clean start
      setEmail('');
      setVerificationCode('');
      setAddress('');
      setUser(null);
      setAuthStep('email');
      
      // Small delay to ensure session is cleared
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log('[CDP Real] Sessions cleared, sending verification request...');
      
      // Real CDP embedded wallet authentication request
      const result = await makeAPICall(
        'https://api.developer.coinbase.com/platform/v1/wallets/auth/email',
        'POST',
        {
          email: emailAddress,
          project_id: 'a353ad87-5af2-4bc7-af5b-884e6aabf088',
        }
      );
      
      setEmail(emailAddress);
      setAuthStep('verification');
      console.log(`[CDP Real] Verification code sent to ${emailAddress}`, result);
    } catch (error) {
      console.error('Error requesting verification:', error);
      setSignInError(error);
      throw error;
    } finally {
      setSigningIn(false);
    }
  }, [signingIn, clearCDPSession, clearSession]);

  /**
   * Step 2: Verify email with code (Real CDP API)
   */
  const verifyEmail = useCallback(async (code: string) => {
    if (!code || !email) return;
    
    // Prevent duplicate verification attempts
    if (authStep === 'authenticated' || isAuthenticated) {
      console.log('[CDP Real] User already authenticated, skipping verification');
      return;
    }
    
    try {
      setSigningIn(true);
      setSignInError(null);
      setVerificationCode(code);
      
      // Real CDP embedded wallet verification
      const result = await makeAPICall(
        'https://api.developer.coinbase.com/platform/v1/wallets/auth/verify',
        'POST',
        {
          email: email,
          verification_code: code,
          project_id: 'a353ad87-5af2-4bc7-af5b-884e6aabf088',
        }
      );
      
      console.log('[CDP Real] Email verified successfully');
      
      // Extract user and wallet info from CDP response
      if (result.wallet && result.wallet.address) {
        const userData = {
          id: result.user_id || `user_${Date.now()}`,
          email: email,
          createdAt: new Date().toISOString(),
        };
        
        setAddress(result.wallet.address);
        setUser(userData);
        setAuthStep('authenticated');
        
        // Save session for persistence
        await saveSession({
          email: email,
          address: result.wallet.address,
          user: userData,
        });
        
        console.log(`[CDP Real] User authenticated with address: ${result.wallet.address}`);
      } else {
        throw new Error('No wallet address received from CDP');
      }
    } catch (error) {
      console.error('Error verifying email:', error);
      
      // Handle "already authenticated" error gracefully
      if (error instanceof Error && error.message.includes('already authenticated')) {
        console.log('[CDP Real] User already authenticated, checking session status');
        // Try to get current user session instead of failing
        try {
          const sessionResult = await makeAPICall(
            'https://api.developer.coinbase.com/platform/v1/wallets/auth/session',
            'GET'
          );
          
          if (sessionResult.wallet && sessionResult.wallet.address) {
            const userData = {
              id: sessionResult.user_id || `user_${Date.now()}`,
              email: email,
              createdAt: new Date().toISOString(),
            };
            
            setAddress(sessionResult.wallet.address);
            setUser(userData);
            setAuthStep('authenticated');
            
            // Save session for persistence
            await saveSession({
              email: email,
              address: sessionResult.wallet.address,
              user: userData,
            });
            
            console.log(`[CDP Real] Restored session with address: ${sessionResult.wallet.address}`);
            return;
          }
        } catch (sessionError) {
          console.error('Error checking session:', sessionError);
        }
      }
      
      setSignInError(error);
      throw error;
    } finally {
      setSigningIn(false);
    }
  }, [email, authStep, isAuthenticated]);

  /**
   * Disconnect wallet and logout (Real CDP API)
   */
  const disconnect = useCallback(async () => {
    try {
      setLoggingOut(true);
      
      // Real CDP logout call
      await makeAPICall(
        'https://api.developer.coinbase.com/platform/v1/wallets/auth/logout',
        'POST',
        {
          project_id: 'a353ad87-5af2-4bc7-af5b-884e6aabf088',
        }
      );
      
      setEmail('');
      setVerificationCode('');
      setAddress('');
      setUser(null);
      setAuthStep('email');
      
      // Clear saved session
      await clearSession();
      
      console.log('[CDP Real] User logged out');
    } catch (error) {
      console.error('Error during logout:', error);
      // Even if logout fails, clear local state
      setEmail('');
      setVerificationCode('');
      setAddress('');
      setUser(null);
      setAuthStep('email');
      await clearSession();
      throw error;
    } finally {
      setLoggingOut(false);
    }
  }, []);

  /**
   * Export wallet private key (Real CDP API)
   */
  const exportPrivateKey = useCallback(async () => {
    try {
      if (!isAuthenticated) {
        throw new Error('Must be authenticated to export wallet');
      }

      setExporting(true);
      setExportError(null);
      
      // Real CDP wallet export call
      const result = await makeAPICall(
        'https://api.developer.coinbase.com/platform/v1/wallets/export',
        'POST',
        {
          wallet_address: address,
          project_id: 'a353ad87-5af2-4bc7-af5b-884e6aabf088',
        }
      );

      console.log('[CDP Real] Wallet exported');
      return result;
    } catch (error) {
      console.error('Error exporting wallet:', error);
      setExportError(error);
      throw error;
    } finally {
      setExporting(false);
    }
  }, [isAuthenticated, address]);

  /**
   * Send a test transaction (Real CDP API)
   */
  const sendTestTransaction = useCallback(async () => {
    try {
      if (!isAuthenticated || !address) {
        throw new Error('Must be authenticated to send transaction');
      }

      setSendingTx(true);
      setTxError(null);
      
      // Real CDP transaction send
      const result = await makeAPICall(
        'https://api.developer.coinbase.com/platform/v1/wallets/transactions/send',
        'POST',
        {
          wallet_address: address,
          to_address: address,
          amount: '0',
          asset_symbol: 'ETH',
          network: 'base-sepolia',
          project_id: 'a353ad87-5af2-4bc7-af5b-884e6aabf088',
        }
      );

      console.log(`[CDP Real] Transaction sent: ${result.transaction_hash}`);
      return result;
    } catch (error) {
      console.error('Error sending test transaction:', error);
      setTxError(error);
      throw error;
    } finally {
      setSendingTx(false);
    }
  }, [isAuthenticated, address]);

  /**
   * Load saved session on mount
   */
  useEffect(() => {
    const initializeSession = async () => {
      try {
        const savedSession = await loadSession();
        if (savedSession && !isAuthenticated) {
          setEmail(savedSession.email);
          setAddress(savedSession.address);
          setUser(savedSession.user);
          setAuthStep('authenticated');
          console.log(`[CDP Real] Restored saved session for ${savedSession.email}`);
        }
      } catch (error) {
        console.error('Error initializing session:', error);
      }
    };

    initializeSession();
  }, [loadSession, isAuthenticated]);

  return {
    // Authentication state
    isAuthenticated,
    isConnecting,
    authStep,
    email,
    address,
    user,
    
    // Authentication actions
    requestVerification,
    verifyEmail,
    disconnect,
    
    // Wallet operations
    exportPrivateKey,
    sendTestTransaction,
    clearCDPSession,
    
    // Loading states
    signingIn,
    addressLoading,
    userLoading,
    loggingOut,
    exporting,
    sendingTx,
    
    // Errors
    signInError,
    exportError,
    txError,
  };
}
