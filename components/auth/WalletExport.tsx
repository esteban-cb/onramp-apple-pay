import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { COLORS } from '../../constants/colors';
import { useEmbeddedWallet } from '../../hooks/useEmbeddedWallet';

const { BLUE, DARK_BG, CARD_BG, BORDER, TEXT_PRIMARY, TEXT_SECONDARY, WHITE } = COLORS;

interface WalletExportProps {
  visible: boolean;
  onClose: () => void;
}

export function WalletExport({ visible, onClose }: WalletExportProps) {
  const [exportData, setExportData] = useState<any>(null);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  
  const {
    isAuthenticated,
    address,
    exportPrivateKey,
    exporting,
    exportError,
  } = useEmbeddedWallet();

  const handleExport = useCallback(async () => {
    if (!isAuthenticated) {
      Alert.alert('Error', 'You must be signed in to export your wallet');
      return;
    }

    // Show security warning first
    Alert.alert(
      'Export Wallet',
      'This will reveal your private key. Anyone with access to your private key can control your wallet and funds. Only export if you understand the risks.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'I Understand', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await exportPrivateKey();
              setExportData(result);
            } catch (error) {
              Alert.alert(
                'Export Failed',
                'Unable to export wallet. Please try again.'
              );
            }
          }
        }
      ]
    );
  }, [isAuthenticated, exportPrivateKey]);

  const handleCopyPrivateKey = useCallback(() => {
    if (exportData?.privateKey) {
      // In a real app, you'd use Clipboard API
      Alert.alert(
        'Private Key',
        'Private key would be copied to clipboard in a production app.',
        [{ text: 'OK' }]
      );
    }
  }, [exportData]);

  const handleClose = useCallback(() => {
    setExportData(null);
    setShowPrivateKey(false);
    onClose();
  }, [onClose]);

  if (!isAuthenticated) {
    return (
      <Modal visible={visible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.title}>Wallet Export</Text>
            <Text style={styles.message}>
              You must be signed in to export your wallet.
            </Text>
            <Pressable onPress={onClose} style={styles.button}>
              <Text style={styles.buttonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Export Wallet</Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={TEXT_PRIMARY} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.walletInfo}>
              <Text style={styles.sectionTitle}>Wallet Address</Text>
              <View style={styles.addressContainer}>
                <Text style={styles.addressText}>{address}</Text>
              </View>
            </View>

            <View style={styles.warningContainer}>
              <Ionicons name="warning" size={24} color="#FF6B6B" />
              <Text style={styles.warningText}>
                Your private key gives complete control over your wallet. Never share it with anyone.
              </Text>
            </View>

            {!exportData ? (
              <Pressable
                onPress={handleExport}
                disabled={exporting}
                style={({ pressed }) => [
                  styles.exportButton,
                  exporting && { opacity: 0.6 },
                  pressed && { opacity: 0.85 },
                ]}
              >
                {exporting ? (
                  <ActivityIndicator size="small" color={WHITE} />
                ) : (
                  <>
                    <Ionicons name="download-outline" size={20} color={WHITE} />
                    <Text style={styles.exportButtonText}>Export Private Key</Text>
                  </>
                )}
              </Pressable>
            ) : (
              <View style={styles.exportedData}>
                <Text style={styles.sectionTitle}>Private Key</Text>
                <View style={styles.privateKeyContainer}>
                  <Text style={styles.privateKeyText}>
                    {showPrivateKey 
                      ? (exportData.privateKey || 'Private key not available') 
                      : '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'
                    }
                  </Text>
                  <View style={styles.privateKeyActions}>
                    <Pressable
                      onPress={() => setShowPrivateKey(!showPrivateKey)}
                      style={styles.actionButton}
                    >
                      <Ionicons 
                        name={showPrivateKey ? "eye-off" : "eye"} 
                        size={20} 
                        color={BLUE} 
                      />
                    </Pressable>
                    <Pressable
                      onPress={handleCopyPrivateKey}
                      style={styles.actionButton}
                    >
                      <Ionicons name="copy" size={20} color={BLUE} />
                    </Pressable>
                  </View>
                </View>

                {exportData.seedPhrase && (
                  <>
                    <Text style={styles.sectionTitle}>Recovery Phrase</Text>
                    <View style={styles.seedPhraseContainer}>
                      <Text style={styles.seedPhraseText}>
                        {exportData.seedPhrase}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            )}

            {exportError && (
              <Text style={styles.errorText}>
                {exportError.message || 'Export failed. Please try again.'}
              </Text>
            )}

            <Text style={styles.disclaimer}>
              Keep your private key safe and secure. Coinbase cannot recover your wallet if you lose your private key.
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(10, 11, 13, 0.8)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: CARD_BG,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  closeButton: {
    padding: 4,
  },
  walletInfo: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: TEXT_PRIMARY,
    marginBottom: 8,
  },
  addressContainer: {
    backgroundColor: DARK_BG,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  addressText: {
    color: TEXT_SECONDARY,
    fontSize: 14,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  warningText: {
    color: "#FF6B6B",
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  exportButton: {
    backgroundColor: BLUE,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    marginBottom: 20,
  },
  exportButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: WHITE,
  },
  exportedData: {
    marginBottom: 20,
  },
  privateKeyContainer: {
    backgroundColor: DARK_BG,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 16,
  },
  privateKeyText: {
    color: TEXT_SECONDARY,
    fontSize: 14,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
    lineHeight: 20,
    marginBottom: 12,
  },
  privateKeyActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  actionButton: {
    padding: 8,
  },
  seedPhraseContainer: {
    backgroundColor: DARK_BG,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 16,
  },
  seedPhraseText: {
    color: TEXT_SECONDARY,
    fontSize: 14,
    lineHeight: 20,
  },
  disclaimer: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    textAlign: 'center',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  message: {
    fontSize: 16,
    color: TEXT_SECONDARY,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
  },
  button: {
    backgroundColor: BLUE,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: WHITE,
  },
  errorText: {
    color: "#FF6B6B",
    fontSize: 14,
    textAlign: 'center',
    marginVertical: 10,
  },
});
