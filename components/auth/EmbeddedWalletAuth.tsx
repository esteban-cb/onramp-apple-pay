import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { COLORS } from '../../constants/colors';
import { useEmbeddedWallet } from '../../hooks/useEmbeddedWallet';

const { BLUE, DARK_BG, CARD_BG, BORDER, TEXT_PRIMARY, TEXT_SECONDARY, WHITE } = COLORS;

interface EmbeddedWalletAuthProps {
  onWalletConnected?: (address: string) => void;
}

export function EmbeddedWalletAuth({ onWalletConnected }: EmbeddedWalletAuthProps) {
  const [emailInput, setEmailInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  
  const {
    isAuthenticated,
    isConnecting,
    authStep,
    email,
    address,
    user,
    requestVerification,
    verifyEmail,
    disconnect,
    signInError,
    isSignedIn,
    addressLoading,
  } = useEmbeddedWallet();

  // Debug logging
  console.log('[Debug] EmbeddedWalletAuth render state:', {
    isAuthenticated,
    isConnecting,
    authStep,
    email,
    address,
    isSignedIn,
    addressLoading,
    signInError: signInError?.message
  });

  // Handle email submission
  const handleEmailSubmit = useCallback(async () => {
    if (!emailInput.trim()) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    try {
      await requestVerification(emailInput.trim());
      Alert.alert(
        'Verification Sent', 
        `We've sent a verification code to ${emailInput}. Please check your email.`
      );
    } catch (error) {
      Alert.alert(
        'Sign In Failed', 
        'Unable to send verification code. Please try again.'
      );
    }
  }, [emailInput, requestVerification]);

  // Handle verification code submission
  const handleCodeSubmit = useCallback(async () => {
    if (!codeInput.trim()) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }

    try {
      await verifyEmail(codeInput.trim());
      // Success will be handled by the hook's state changes
    } catch (error) {
      Alert.alert(
        'Verification Failed', 
        'Invalid verification code. Please try again.'
      );
    }
  }, [codeInput, verifyEmail]);

  // Handle wallet disconnect
  const handleDisconnect = useCallback(async () => {
    try {
      await disconnect();
      setEmailInput('');
      setCodeInput('');
    } catch (error) {
      Alert.alert('Error', 'Failed to disconnect wallet');
    }
  }, [disconnect]);

  // Handle manual session clearing
  const handleClearSession = useCallback(async () => {
    try {
      await disconnect();
      setEmailInput('');
      setCodeInput('');
      Alert.alert('Success', 'Session cleared. You can now try signing in again.');
    } catch (error) {
      Alert.alert('Error', 'Failed to clear session');
    }
  }, [disconnect]);

  // Notify parent when wallet is connected
  React.useEffect(() => {
    if (isAuthenticated && onWalletConnected) {
      // Use address if available, otherwise use a placeholder
      const walletAddress = address || 'authenticated-no-address';
      onWalletConnected(walletAddress);
    }
  }, [isAuthenticated, address, onWalletConnected]);

  // Show connected state
  if (isAuthenticated) {
    console.log('[Debug] Rendering connected state');
    return (
      <View style={styles.connectedContainer}>
        <View style={styles.connectedInfo}>
          <View style={styles.connectedDot} />
          <View style={styles.connectedText}>
            <Text style={styles.connectedTitle}>Wallet Connected</Text>
            <Text style={styles.addressText}>
              {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : 'Address loading...'}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={handleDisconnect}
          disabled={isConnecting}
          style={({ pressed }) => [
            styles.disconnectButton,
            pressed && { opacity: 0.8 },
            isConnecting && { opacity: 0.6 },
          ]}
        >
          {isConnecting ? (
            <ActivityIndicator size="small" color={TEXT_SECONDARY} />
          ) : (
            <Ionicons name="log-out-outline" size={16} color={TEXT_SECONDARY} />
          )}
        </Pressable>
      </View>
    );
  }

  // Show loading state when verification succeeded but wallet is still loading
  if (authStep === 'authenticated' || (isSignedIn && addressLoading)) {
    console.log('[Debug] Showing wallet setup loading screen', {
      authStep,
      isSignedIn,
      addressLoading,
      address,
      isAuthenticated
    });
    
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Setting up your wallet...</Text>
        <ActivityIndicator size="large" color={BLUE} style={{ marginVertical: 20 }} />
        <Text style={styles.subtitle}>
          Your verification was successful. We're preparing your embedded wallet.
        </Text>
      </View>
    );
  }

  // Show verification step
  if (authStep === 'verification') {
    console.log('[Debug] Rendering verification step');
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Enter Verification Code</Text>
        <Text style={styles.subtitle}>
          We sent a code to {email}
        </Text>
        
        <TextInput
          value={codeInput}
          onChangeText={setCodeInput}
          placeholder="Enter 6-digit code"
          placeholderTextColor={TEXT_SECONDARY + "99"}
          style={styles.input}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
        />

        <Pressable
          onPress={handleCodeSubmit}
          disabled={isConnecting || !codeInput.trim()}
          style={({ pressed }) => [
            styles.button,
            (!codeInput.trim() || isConnecting) && { opacity: 0.6 },
            pressed && { opacity: 0.85 },
          ]}
        >
          {isConnecting ? (
            <ActivityIndicator size="small" color={WHITE} />
          ) : (
            <Text style={styles.buttonText}>Verify</Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => {
            setCodeInput('');
            setEmailInput('');
            // Reset to email step would require updating the hook
          }}
          style={styles.backButton}
        >
          <Text style={styles.backText}>Back to Email</Text>
        </Pressable>
      </View>
    );
  }

  // Show email input step
  console.log('[Debug] Rendering email input step');
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign In with Email</Text>
      <Text style={styles.subtitle}>
        Enter your email to create or access your embedded wallet
      </Text>
      
      <TextInput
        value={emailInput}
        onChangeText={setEmailInput}
        placeholder="Enter your email"
        placeholderTextColor={TEXT_SECONDARY + "99"}
        style={styles.input}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <Pressable
        onPress={handleEmailSubmit}
        disabled={isConnecting || !emailInput.trim()}
        style={({ pressed }) => [
          styles.button,
          (!emailInput.trim() || isConnecting) && { opacity: 0.6 },
          pressed && { opacity: 0.85 },
        ]}
      >
        {isConnecting ? (
          <ActivityIndicator size="small" color={WHITE} />
        ) : (
          <Text style={styles.buttonText}>Continue</Text>
        )}
      </Pressable>

      {signInError && (
        <Text style={styles.errorText}>
          {signInError.message || 'Sign in failed. Please try again.'}
        </Text>
      )}

      {signInError && (
        <Pressable
          onPress={handleClearSession}
          style={styles.clearButton}
        >
          <Text style={styles.clearText}>Clear Session & Retry</Text>
        </Pressable>
      )}
    </View>
  );

  // Fallback case - should never reach here
  console.log('[Debug] Fallback case reached - unexpected state');
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Loading...</Text>
      <ActivityIndicator size="large" color={BLUE} style={{ marginVertical: 20 }} />
      <Text style={styles.subtitle}>
        Initializing wallet system...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: CARD_BG,
    borderRadius: 16,
    margin: 16,
    gap: 16,
  },
  connectedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: CARD_BG,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  connectedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  connectedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4ADE80",
    marginRight: 12,
  },
  connectedText: {
    flex: 1,
  },
  connectedTitle: {
    color: TEXT_PRIMARY,
    fontSize: 14,
    fontWeight: '600',
  },
  addressText: {
    color: TEXT_SECONDARY,
    fontSize: 12,
    marginTop: 2,
  },
  disconnectButton: {
    padding: 8,
    borderRadius: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: TEXT_PRIMARY,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: TEXT_SECONDARY,
    textAlign: 'center',
    lineHeight: 20,
  },
  input: {
    backgroundColor: DARK_BG,
    borderColor: BORDER,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: Platform.select({ ios: 16, android: 14, default: 16 }),
    color: TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: '400',
  },
  button: {
    backgroundColor: BLUE,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    
    shadowColor: BLUE,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: WHITE,
  },
  backButton: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  backText: {
    fontSize: 14,
    color: BLUE,
    fontWeight: '500',
  },
  errorText: {
    color: "#FF6B6B",
    fontSize: 12,
    textAlign: 'center',
  },
  clearButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FF6B6B",
    backgroundColor: "transparent",
    alignItems: 'center',
    marginTop: 8,
  },
  clearText: {
    color: "#FF6B6B",
    fontSize: 14,
    fontWeight: '600',
  },
});
