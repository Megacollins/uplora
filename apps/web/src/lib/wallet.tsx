"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createWalletClient, custom, getAddress, type EIP1193Provider, type WalletClient } from "viem";
import { QIE_MAINNET, QIE_WALLET_RDNS } from "@uplora/shared";
import { qie } from "./chain";

/**
 * Wallet connection built on the QIE Wallet integration guide:
 *  - discover providers with EIP-6963 and prefer rdns "me.qiewallet"
 *  - fall back to window.qie, then window.ethereum
 *  - QIE Wallet sets isMetaMask=true, so that flag is never used to tell wallets apart
 *  - QIE Wallet never emits `disconnect`; an empty accountsChanged means the site was disconnected
 */

type Announced = { info: { rdns: string; name: string; icon: string; uuid: string }; provider: EIP1193Provider };

type WalletState = {
  ready: boolean;
  installed: boolean;
  walletName: string | null;
  address: `0x${string}` | null;
  chainId: number | null;
  onQie: boolean;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToQie: () => Promise<boolean>;
  walletClient: () => WalletClient | null;
  clearError: () => void;
};

const Ctx = createContext<WalletState | null>(null);

declare global {
  interface Window {
    qie?: EIP1193Provider;
    ethereum?: EIP1193Provider;
  }
}

function humanError(e: unknown): string {
  const err = e as { code?: number; message?: string };
  if (err?.code === 4001) return "You declined the request in your wallet.";
  if (err?.code === -32002) return "Your wallet already has a pending request. Open it to continue.";
  if (err?.code === 4902) return "QIE network isn't in your wallet yet.";
  return "Something went wrong with your wallet. Please try again.";
}

const DISCONNECTED_KEY = "uplora:disconnected";

/** Error set when no injected wallet is found; the UI pairs it with a "Get QIE Wallet" link. */
export const NO_WALLET_ERROR = "No wallet found. Install QIE Wallet to continue.";

export function WalletProvider({ children }: { children: ReactNode }) {
  const [provider, setProvider] = useState<EIP1193Provider | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [address, setAddress] = useState<`0x${string}` | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // discovery
  useEffect(() => {
    const found: Announced[] = [];
    const onAnnounce = (e: Event) => found.push((e as CustomEvent<Announced>).detail);
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const t = setTimeout(() => {
      const qieW = found.find((p) => p.info.rdns === QIE_WALLET_RDNS);
      const pick = qieW ?? (window.qie ? { provider: window.qie, info: { name: "QIE Wallet" } } : null) ?? found[0] ?? null;
      if (pick) {
        setProvider(pick.provider);
        setWalletName(pick.info.name);
      } else if (window.ethereum) {
        setProvider(window.ethereum);
        setWalletName("Browser wallet");
      }
      setReady(true);
    }, 250);
    return () => {
      clearTimeout(t);
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
    };
  }, []);

  // silent reconnect + events
  useEffect(() => {
    if (!provider) return;
    const onAccounts = (accs: unknown) => {
      const a = accs as string[];
      setAddress(a?.[0] ? getAddress(a[0]) : null);
    };
    const onChain = (id: unknown) => setChainId(parseInt(String(id), 16));
    provider.on?.("accountsChanged", onAccounts as never);
    provider.on?.("chainChanged", onChain as never);
    if (localStorage.getItem(DISCONNECTED_KEY) !== "1") {
      provider.request({ method: "eth_accounts" }).then(onAccounts).catch(() => {});
    }
    provider.request({ method: "eth_chainId" }).then(onChain).catch(() => {});
    return () => {
      provider.removeListener?.("accountsChanged", onAccounts as never);
      provider.removeListener?.("chainChanged", onChain as never);
    };
  }, [provider]);

  const switchToQie = useCallback(async () => {
    if (!provider) return false;
    try {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: QIE_MAINNET.hexId }] });
      return true;
    } catch (e) {
      if ((e as { code?: number }).code === 4902) {
        try {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: QIE_MAINNET.hexId,
                chainName: QIE_MAINNET.name,
                nativeCurrency: QIE_MAINNET.nativeCurrency,
                rpcUrls: [QIE_MAINNET.rpcUrls[0], QIE_MAINNET.rpcUrls[4]],
                blockExplorerUrls: [QIE_MAINNET.explorer.url],
              },
            ],
          });
          return true;
        } catch (e2) {
          setError(humanError(e2));
          return false;
        }
      }
      setError(humanError(e));
      return false;
    }
  }, [provider]);

  const connect = useCallback(async () => {
    setError(null);
    if (!provider) {
      setError(NO_WALLET_ERROR);
      return;
    }
    setConnecting(true);
    try {
      const accs = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      localStorage.removeItem(DISCONNECTED_KEY);
      setAddress(accs[0] ? getAddress(accs[0]) : null);
      const id = parseInt((await provider.request({ method: "eth_chainId" })) as string, 16);
      setChainId(id);
      if (id !== QIE_MAINNET.id) await switchToQie();
    } catch (e) {
      setError(humanError(e));
    } finally {
      setConnecting(false);
    }
  }, [provider, switchToQie]);

  const disconnect = useCallback(() => {
    localStorage.setItem(DISCONNECTED_KEY, "1");
    setAddress(null);
    provider?.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] }).catch(() => {});
  }, [provider]);

  const walletClient = useCallback(() => {
    if (!provider || !address) return null;
    return createWalletClient({ account: address, chain: qie, transport: custom(provider) });
  }, [provider, address]);

  const value = useMemo<WalletState>(
    () => ({
      ready,
      installed: !!provider,
      walletName,
      address,
      chainId,
      onQie: chainId === QIE_MAINNET.id,
      connecting,
      error,
      connect,
      disconnect,
      switchToQie,
      walletClient,
      clearError: () => setError(null),
    }),
    [ready, provider, walletName, address, chainId, connecting, error, connect, disconnect, switchToQie, walletClient],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWallet outside WalletProvider");
  return v;
}
