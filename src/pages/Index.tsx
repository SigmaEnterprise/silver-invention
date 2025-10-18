import { useSeoMeta } from '@unhead/react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { LoginArea } from '@/components/auth/LoginArea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Copy, Check, Bitcoin, KeyRound, RefreshCw, Wallet, Send } from 'lucide-react';
import { useState } from 'react';
import * as bitcoin from 'bitcoinjs-lib';
import { useQuery } from '@tanstack/react-query';
import { SendBitcoinDialog } from '@/components/SendBitcoinDialog';
import { useNsecAccess } from '@/hooks/useNsecAccess';

const Index = () => {
  useSeoMeta({
    title: 'Nostr to Bitcoin Address Converter',
    description: 'Convert your Nostr public key to a Bitcoin address for receiving payments.',
  });

  const { user } = useCurrentUser();
  const { hasNsecAccess } = useNsecAccess();
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [copiedPubkey, setCopiedPubkey] = useState(false);
  const [isSendDialogOpen, setIsSendDialogOpen] = useState(false);

  // Convert Nostr pubkey (hex) to Bitcoin address
  const getBitcoinAddress = (pubkeyHex: string): string => {
    try {
      // Convert hex pubkey to buffer (32 bytes)
      const pubkeyBuffer = Buffer.from(pubkeyHex, 'hex');

      // Nostr uses 32-byte x-only pubkeys (Schnorr/BIP 340)
      // Bitcoin Taproot (P2TR) also uses 32-byte x-only pubkeys!
      // This is a perfect match - no conversion needed

      // Create a P2TR (Pay to Taproot) address
      // This is the modern Bitcoin address format that uses Schnorr signatures
      const { address } = bitcoin.payments.p2tr({
        internalPubkey: pubkeyBuffer,
        network: bitcoin.networks.bitcoin,
      });

      return address || '';
    } catch (error) {
      console.error('Error generating Bitcoin address:', error);
      return '';
    }
  };

  const bitcoinAddress = user ? getBitcoinAddress(user.pubkey) : '';

  // Fetch Bitcoin balance and transaction data from Blockstream API
  const { data: addressData, isLoading: isLoadingBalance, error: balanceError, refetch: refetchBalance } = useQuery({
    queryKey: ['bitcoin-balance', bitcoinAddress],
    queryFn: async () => {
      if (!bitcoinAddress) return null;

      const response = await fetch(`https://blockstream.info/api/address/${bitcoinAddress}`);
      if (!response.ok) {
        throw new Error('Failed to fetch balance');
      }

      const data = await response.json();

      // Confirmed balance (from blockchain)
      const confirmedBalance = data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum;

      // Pending balance (from mempool - unconfirmed transactions)
      const pendingBalance = data.mempool_stats.funded_txo_sum - data.mempool_stats.spent_txo_sum;

      return {
        balance: confirmedBalance, // confirmed only
        pendingBalance: pendingBalance, // pending/unconfirmed
        totalBalance: confirmedBalance + pendingBalance, // total including pending
        totalReceived: data.chain_stats.funded_txo_sum,
        totalSent: data.chain_stats.spent_txo_sum,
        txCount: data.chain_stats.tx_count,
        pendingTxCount: data.mempool_stats.tx_count,
      };
    },
    enabled: !!bitcoinAddress,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Convert satoshis to BTC
  const satsToBTC = (sats: number) => (sats / 100000000).toFixed(8);

  const copyToClipboard = async (text: string, type: 'address' | 'pubkey') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'address') {
        setCopiedAddress(true);
        setTimeout(() => setCopiedAddress(false), 2000);
      } else {
        setCopiedPubkey(true);
        setTimeout(() => setCopiedPubkey(false), 2000);
      }
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-purple-600 rounded-full blur-xl opacity-50 animate-pulse"></div>
              <div className="relative bg-white dark:bg-gray-800 p-6 rounded-full shadow-2xl">
                <Bitcoin className="w-16 h-16 text-orange-500" />
              </div>
            </div>
          </div>

          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-orange-600 to-purple-600">
            Nostr to Bitcoin
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-4">
            Transform your Nostr identity into a Bitcoin address
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
            Your Nostr public key can be used as a Bitcoin public key, allowing you to receive Bitcoin payments directly to your Nostr identity.
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-2xl mx-auto">
          {!user ? (
            <Card className="border-2 border-dashed border-gray-300 dark:border-gray-700 shadow-xl">
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-2xl flex items-center justify-center gap-2">
                  <KeyRound className="w-6 h-6 text-purple-600" />
                  Get Started
                </CardTitle>
                <CardDescription className="text-base">
                  Log in with your Nostr account to generate your Bitcoin address
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center pb-8">
                <LoginArea className="max-w-sm w-full" />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Balance Card */}
              <Card className="shadow-2xl border-2 border-green-200 dark:border-green-900 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-gray-800 dark:to-gray-900">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-2xl">
                      <Wallet className="w-6 h-6 text-green-600" />
                      Balance
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => refetchBalance()}
                      disabled={isLoadingBalance}
                      className="h-8 w-8 p-0"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoadingBalance ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                  <CardDescription>
                    Live balance from the Bitcoin blockchain
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isLoadingBalance ? (
                    <div className="space-y-3">
                      <Skeleton className="h-16 w-full" />
                      <div className="grid grid-cols-3 gap-4">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                      </div>
                    </div>
                  ) : balanceError ? (
                    <div className="text-center py-4 text-red-600 dark:text-red-400">
                      <p className="text-sm">Failed to fetch balance. Please try again.</p>
                    </div>
                  ) : addressData ? (
                    <>
                      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border-2 border-green-300 dark:border-green-800">
                        <div className="text-center space-y-3">
                          <div>
                            <div className="text-4xl font-bold text-green-600 dark:text-green-400 mb-1">
                              {satsToBTC(addressData.totalBalance)} BTC
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {addressData.totalBalance.toLocaleString()} satoshis
                            </div>
                          </div>

                          {addressData.pendingBalance > 0 && (
                            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                              <div className="flex items-center justify-center gap-4 text-sm">
                                <div className="text-green-700 dark:text-green-300">
                                  <span className="font-medium">Confirmed:</span> {satsToBTC(addressData.balance)} BTC
                                </div>
                                <div className="text-orange-600 dark:text-orange-400 flex items-center gap-1">
                                  <RefreshCw className="w-3 h-3 animate-spin" />
                                  <span className="font-medium">Pending:</span> {satsToBTC(addressData.pendingBalance)} BTC
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Received</div>
                          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {satsToBTC(addressData.totalReceived)}
                          </div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Sent</div>
                          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {satsToBTC(addressData.totalSent)}
                          </div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Transactions</div>
                          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {addressData.txCount}
                            {addressData.pendingTxCount > 0 && (
                              <span className="text-orange-600 dark:text-orange-400"> (+{addressData.pendingTxCount})</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Send Bitcoin Button */}
                      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                        <Button
                          onClick={() => setIsSendDialogOpen(true)}
                          disabled={!hasNsecAccess || (addressData?.totalBalance || 0) === 0}
                          className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white shadow-lg"
                          size="lg"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          Send Bitcoin
                        </Button>
                        {!hasNsecAccess && (
                          <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-2">
                            ⚠️ Sending requires nsec login
                          </p>
                        )}
                      </div>
                    </>
                  ) : null}
                </CardContent>
              </Card>

              {/* Send Bitcoin Dialog */}
              <SendBitcoinDialog
                isOpen={isSendDialogOpen}
                onClose={() => setIsSendDialogOpen(false)}
              />

              {/* Bitcoin Address Card */}
              <Card className="shadow-2xl border-2 border-orange-200 dark:border-orange-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Bitcoin className="w-6 h-6 text-orange-500" />
                    Your Bitcoin Address
                  </CardTitle>
                  <CardDescription>
                    Send Bitcoin to this address derived from your Nostr public key
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-gradient-to-r from-orange-50 to-purple-50 dark:from-gray-800 dark:to-gray-800 p-6 rounded-lg border-2 border-orange-300 dark:border-orange-800">
                    <p className="font-mono text-lg break-all text-center text-gray-900 dark:text-gray-100">
                      {bitcoinAddress}
                    </p>
                  </div>

                  <Button
                    onClick={() => copyToClipboard(bitcoinAddress, 'address')}
                    className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-lg"
                    size="lg"
                  >
                    {copiedAddress ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy Bitcoin Address
                      </>
                    )}
                  </Button>

                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                      ⚠️ <strong>Important:</strong> Make sure you have access to your Nostr private key to spend these funds.
                      The same key pair works for both Nostr and Bitcoin.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Nostr Pubkey Card */}
              <Card className="shadow-xl border-2 border-purple-200 dark:border-purple-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-purple-600" />
                    Your Nostr Public Key
                  </CardTitle>
                  <CardDescription>
                    This is your Nostr identity (hex format)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="font-mono text-sm break-all text-gray-700 dark:text-gray-300">
                      {user.pubkey}
                    </p>
                  </div>

                  <Button
                    onClick={() => copyToClipboard(user.pubkey, 'pubkey')}
                    variant="outline"
                    className="w-full"
                  >
                    {copiedPubkey ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy Public Key
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* How it Works */}
              <Card className="shadow-lg bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 border-blue-200 dark:border-blue-900">
                <CardHeader>
                  <CardTitle className="text-lg">How It Works</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                  <p>
                    <strong>1. Same Cryptography:</strong> Both Nostr and Bitcoin Taproot use the same cryptographic scheme:
                    secp256k1 elliptic curve with Schnorr signatures (BIP 340).
                  </p>
                  <p>
                    <strong>2. Address Generation:</strong> Your Nostr public key (32-byte x-only key) is used directly as a
                    Bitcoin Taproot address (starting with 'bc1p'). No conversion needed!
                  </p>
                  <p>
                    <strong>3. Spending Funds:</strong> To spend Bitcoin sent to this address, you'll need to use
                    your Nostr private key with Bitcoin wallet software that supports Taproot and Schnorr signatures.
                  </p>
                  <p className="text-xs text-orange-600 dark:text-orange-400 pt-2 border-t border-blue-200 dark:border-blue-800">
                    <strong>Warning:</strong> This is an experimental feature. Always test with small amounts first.
                    Ensure you have secure backups of your Nostr private key.
                  </p>
                </CardContent>
              </Card>

              {/* Account Switcher */}
              <div className="flex justify-center pt-4">
                <LoginArea className="max-w-sm w-full" />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-16 text-sm text-gray-500 dark:text-gray-400">
          <p>
            Vibed with{' '}
            <a
              href="https://soapbox.pub/mkstack"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-semibold"
            >
              MKStack
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Index;
