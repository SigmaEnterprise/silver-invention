# Nostr to Bitcoin Wallet

A Bitcoin wallet that uses your Nostr identity. Send and receive Bitcoin using the same cryptographic keys that power your Nostr account.

## How It Works

Nostr and Bitcoin Taproot both use secp256k1 with Schnorr signatures (BIP 340). Your Nostr public key is directly compatible with Bitcoin Taproot addresses (P2TR), enabling a unified key pair for both protocols.

## Features

- 🔑 **Nostr Authentication**: Login with any NIP-07 browser extension
- 💰 **Bitcoin Wallet**: Full wallet functionality with your Nostr keys
- 📊 **Live Balance**: Real-time blockchain data via Blockstream API
- 🎨 **Modern UI**: Responsive design with light/dark mode
- 🔄 **Multi-Account**: Switch between Nostr accounts seamlessly

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test
```

## Technology Stack

- React 18 + TypeScript + Vite
- TailwindCSS + shadcn/ui
- Nostrify (Nostr protocol)
- bitcoinjs-lib (Bitcoin protocol)
- TanStack Query

## Security Warning

⚠️ **Experimental**: Your Nostr private key controls both your identity and Bitcoin funds. Always test with small amounts and keep secure backups.

## License

MIT

---

**Vibed with [MKStack](https://soapbox.pub/mkstack)**
