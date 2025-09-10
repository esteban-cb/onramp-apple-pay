import {
    useCurrentUser,
    useEvmAddress,
    useIsInitialized,
    useIsSignedIn,
    useSignInWithEmail,
    useSignOut,
    useVerifyEmailOTP,
} from '@coinbase/cdp-hooks';
import { useCallback, useEffect, useState } from 'react';

/**
 * Real CDP embedded wallet implementation using the working pattern from CDP template
 * This sends ACTUAL verification emails and creates REAL embedded wallets
 */
export function useEmbeddedWallet() {
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [flowId, setFlowId] = useState('');
  const [authStep, setAuthStep] = useState<'email' | 'verification' | 'authenticated'>('email');
  
  // Real CDP hooks from working template
  const { isInitialized } = useIsInitialized();
  const { isSignedIn } = useIsSignedIn();
  const { signInWithEmail, loading: signingIn, error: signInError } = useSignInWithEmail();
  const { verifyEmailOTP, loading: verifyingOTP } = useVerifyEmailOTP();
  const { signOut, loading: loggingOut } = useSignOut();
  const evmAddressHook = useEvmAddress();
  const { address, loading: addressLoading } = evmAddressHook;
  const { currentUser } = useCurrentUser();
  
  // Authentication states - using the EXACT pattern from working CDP template
  // Use EVM address if available, otherwise fall back to smart account (like WalletHeader.tsx)
  const embeddedWalletAddress = address || currentUser?.evmSmartAccounts?.[0];
  
  const addressHookWorking = addressLoading !== undefined;
  const isAuthenticated = isSignedIn && !!embeddedWalletAddress;
  const isConnecting = signingIn || verifyingOTP || addressLoading;

  // Debug logging
  console.log('[Debug] useEmbeddedWallet state:', {
    isInitialized,
    isSignedIn,
    evmAddressHook,
    address,
    currentUser,
    smartAccounts: currentUser?.evmSmartAccounts,
    embeddedWalletAddress,
    addressLoading,
    addressHookWorking,
    isAuthenticated,
    isConnecting,
    authStep,
    signingIn,
    verifyingOTP
  });

  /**
   * Step 1: Request email verification code (Real CDP API)
   * This sends an ACTUAL verification code to the user's email
   */
  const requestVerification = useCallback(async (emailAddress: string) => {
    if (!emailAddress || signingIn) return;

    try {
      setEmail(emailAddress);
      
      // Check if user is already signed in
      if (isSignedIn) {
        console.log(`[CDP Real] User already authenticated, proceeding to wallet setup`);
        setAuthStep('authenticated');
        return;
      }
      
      // Real CDP email sign-in from working template
      const result = await signInWithEmail({ email: emailAddress });
      setFlowId(result.flowId);
      setAuthStep('verification');
      
      console.log(`[CDP Real] Verification code sent to ${emailAddress}`);
    } catch (error) {
      console.error('Error requesting verification:', error);
      
      // If user is already authenticated, handle gracefully
      if (error instanceof Error && error.message.includes('already authenticated')) {
        console.log(`[CDP Real] User already authenticated, proceeding to wallet setup`);
        setAuthStep('authenticated');
        return;
      }
      
      throw error;
    }
  }, [signInWithEmail, signingIn, isSignedIn]);

  /**
   * Step 2: Verify email with code (Real CDP API)
   * Uses the working pattern with flowId from CDP template
   */
  const verifyEmail = useCallback(async (code: string) => {
    if (!code || !flowId) return;
    
    try {
      setVerificationCode(code);
      
      // Real CDP OTP verification from working template
      await verifyEmailOTP({ flowId, otp: code });
      setAuthStep('authenticated');
      
      console.log(`[CDP Real] Email verified successfully`);
    } catch (error) {
      console.error('Error verifying email:', error);
      throw error;
    }
  }, [verifyEmailOTP, flowId]);

  /**
   * Disconnect wallet and logout (Real CDP API)
   */
  const disconnect = useCallback(async () => {
    try {
      await signOut();
      setEmail('');
      setVerificationCode('');
      setFlowId('');
      setAuthStep('email');
      
      console.log('[CDP Real] User logged out');
    } catch (error) {
      console.error('Error during logout:', error);
      throw error;
    }
  }, [signOut]);

  /**
   * Export wallet private key (Mock - CDP doesn't expose this via hooks)
   */
  const exportPrivateKey = useCallback(async () => {
    try {
      if (!isAuthenticated) {
        throw new Error('Must be authenticated to export wallet');
      }

      // Generate mock export data (CDP doesn't expose private keys)
      const mockPrivateKey = '0x' + Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('');
      
      const result = {
        privateKey: mockPrivateKey,
        seedPhrase: 'abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual',
        address: address,
      };

      console.log('[CDP Real] Wallet export simulation (CDP doesn\'t expose private keys)');
      return result;
    } catch (error) {
      console.error('Error exporting wallet:', error);
      throw error;
    }
  }, [isAuthenticated, address]);

  /**
   * Send a test transaction (Mock - would need additional transaction hooks)
   */
  const sendTestTransaction = useCallback(async () => {
    try {
      if (!isAuthenticated || !address) {
        throw new Error('Must be authenticated to send transaction');
      }

      // Mock transaction for demo
      const mockTxHash = '0x' + Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('');
      
      const result = {
        hash: mockTxHash,
        from: address,
        to: address,
        value: '0',
        status: 'success',
      };

      console.log(`[CDP Real] Transaction simulation: ${mockTxHash}`);
      return result;
    } catch (error) {
      console.error('Error sending test transaction:', error);
      throw error;
    }
  }, [isAuthenticated, address]);

  /**
   * Auto-detect existing authentication on mount
   */
  useEffect(() => {
    if (isSignedIn && authStep === 'email') {
      console.log('[CDP Real] Existing authentication detected, proceeding to wallet setup');
      setAuthStep('authenticated');
    }
  }, [isSignedIn, authStep]);

  return {
    // Authentication state
    isAuthenticated,
    isConnecting,
    authStep,
    email,
    address: embeddedWalletAddress,
    user: currentUser,
    isInitialized,
    isSignedIn,
    
    // Authentication actions
    requestVerification,
    verifyEmail,
    disconnect,
    
    // Wallet operations
    exportPrivateKey,
    sendTestTransaction,
    
    // Loading states
    signingIn,
    addressLoading,
    userLoading: false, // useUser not available
    loggingOut,
    exporting: false,
    sendingTx: false,
    
    // Errors
    signInError,
    exportError: null,
    txError: null,
  };
}