
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ApplePayWidget, OnrampForm, useOnramp } from "../components";
import { EmbeddedWalletAuth } from "../components/auth/EmbeddedWalletAuth";
import { WalletExport } from "../components/auth/WalletExport";
import { CoinbaseAlert } from "../components/ui/CoinbaseAlerts";
import { COLORS } from "../constants/colors";
import { useEmbeddedWallet } from "../hooks/useEmbeddedWallet";


const { BLUE, DARK_BG, CARD_BG, BORDER, TEXT_PRIMARY, TEXT_SECONDARY, WHITE } = COLORS;

export default function Index() {
  const [address, setAddress] = useState("");
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [showExport, setShowExport] = useState(false);
  
  // Get embedded wallet info
  const { disconnect, email: walletEmail, user: walletUser } = useEmbeddedWallet();
  
  const isConnected = address.length > 0;
  console.log('[Debug] Main app state:', { address, isConnected });

  // Handle wallet connection from embedded wallet
  const handleWalletConnected = useCallback((walletAddress: string) => {
    console.log('[Debug] handleWalletConnected called with:', walletAddress);
    setAddress(walletAddress);
    setAlertMessage(`Embedded Wallet connected: ${walletAddress}`);
    setShowAlert(true);
    console.log('[Debug] Address set to:', walletAddress);
  }, []);

  const [applePayAlert, setApplePayAlert] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info'
  });


  const { 
    createOrder, 
    closeApplePay, 
    options,
    isLoadingOptions,
    getAvailableNetworks,
    getAvailableAssets,
    fetchOptions,
    applePayVisible, 
    hostedUrl, 
    isProcessingPayment,
    setTransactionStatus,
    setIsProcessingPayment 
  } = useOnramp();

  // Enhanced createOrder that includes embedded wallet email
  const createOrderWithWalletData = useCallback(async (formData: any) => {
    const enhancedFormData = {
      ...formData,
      email: walletEmail || 'demo@example.com', // Use embedded wallet email
      // Phone number will be handled by useOnramp hook based on sandbox mode
    };
    
    console.log('[Debug] Creating order with embedded wallet email:', enhancedFormData.email);
    return createOrder(enhancedFormData);
  }, [createOrder, walletEmail]);

  // Fetch options on component mount
  useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);
    
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Onramp V2 Demo</Text>
        {isConnected && (
          <View style={styles.headerButtons}>
            <Pressable
              onPress={async () => {
                try {
                  console.log('[Debug] Starting sign out process...');
                  // First disconnect from CDP
                  await disconnect();
                  // Then clear local state
                  setAddress('');
                  setAlertMessage('Signed out successfully');
                  setShowAlert(true);
                  console.log('[Debug] Sign out completed');
                } catch (error) {
                  console.error('[Debug] Error during sign out:', error);
                  // Even if CDP disconnect fails, clear local state
                  setAddress('');
                  setAlertMessage('Signed out (with errors)');
                  setShowAlert(true);
                }
              }}
              style={({ pressed }) => [
                styles.signOutButton,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons name="log-out-outline" size={14} color="#FF6B6B" />
              <Text style={styles.signOutButtonText}>Sign Out</Text>
            </Pressable>
            <Pressable
              onPress={() => setShowExport(true)}
              style={({ pressed }) => [
                styles.exportButton,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons name="download-outline" size={14} color={BLUE} />
              <Text style={styles.exportButtonText}>Export</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Embedded Wallet Authentication */}
      {!isConnected && (
        <EmbeddedWalletAuth onWalletConnected={handleWalletConnected} />
      )}

      {/* Show onramp form only when wallet is connected */}
      {isConnected && (
        <OnrampForm
          address={address}
          onAddressChange={setAddress}
          onSubmit={createOrderWithWalletData}
          isLoading={isProcessingPayment}
          options={options}
          isLoadingOptions={isLoadingOptions}
          getAvailableNetworks={getAvailableNetworks}
          getAvailableAssets={getAvailableAssets}
        />
      )}

      {applePayVisible && (
        <ApplePayWidget
          paymentUrl={hostedUrl}
          onClose={() => {
            closeApplePay(); // Stop loading when closed
          }}
          setIsProcessingPayment={setIsProcessingPayment}
          onAlert={(title, message, type) => {
            setApplePayAlert({ visible: true, title, message, type });
          }}
        />
      )}
      {/* OnrampForm Alert - Wallet Connection (Always Success) */}
      <CoinbaseAlert
        visible={showAlert}
        title="Success"
        message={alertMessage}
        onConfirm={() => setShowAlert(false)}
      />
      {/* ApplePayWidget Alert */}
      <CoinbaseAlert
        visible={applePayAlert.visible}
        title={applePayAlert.title}
        message={applePayAlert.message}
        type={applePayAlert.type}
        onConfirm={() => setApplePayAlert(prev => ({ ...prev, visible: false }))}
      />

      {/* Wallet Export Modal */}
      <WalletExport
        visible={showExport}
        onClose={() => setShowExport(false)}
      />
    </View>
    
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_BG, 
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: CARD_BG, 
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: TEXT_PRIMARY,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  signOutButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    minWidth: 80,
  },
  signOutButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#FF6B6B',
  },
  exportButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: BLUE,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    minWidth: 70,
  },
  exportButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: BLUE,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoContainer: {
    width: 24,
    height: 24,
    borderRadius: 4,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '700',
  },
});

