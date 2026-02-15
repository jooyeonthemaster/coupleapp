import { useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CurrencyBalance {
  coins: number;
  gems: number;
}

export interface CurrencyTransaction {
  id: string;
  type: 'earn' | 'spend';
  currency: 'coins' | 'gems';
  amount: number;
  reason: string;
  itemId?: string;
  timestamp: string;
}

const STORAGE_KEY = 'virtual_currency';
const HISTORY_KEY = 'currency_history';

const DEFAULT_BALANCE: CurrencyBalance = {
  coins: 100, // Starting coins for new users
  gems: 5,    // Starting gems for new users
};

/**
 * Hook for virtual currency management (coins + gems).
 *
 * Coins are earned through daily activities (missions, diary entries, streaks).
 * Gems are the premium currency earned through special achievements or purchased.
 * Both can be spent in the pet shop for cosmetic items.
 */
export function useCurrency() {
  const [balance, setBalance] = useState<CurrencyBalance>(DEFAULT_BALANCE);
  const [history, setHistory] = useState<CurrencyTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Load balance from storage
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setBalance(JSON.parse(stored));
        }
        const historyStored = await AsyncStorage.getItem(HISTORY_KEY);
        if (historyStored) {
          setHistory(JSON.parse(historyStored));
        }
      } catch {
        // Use defaults
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const saveBalance = useCallback(async (newBalance: CurrencyBalance) => {
    setBalance(newBalance);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newBalance));
  }, []);

  const addTransaction = useCallback(
    async (tx: Omit<CurrencyTransaction, 'id' | 'timestamp'>) => {
      const transaction: CurrencyTransaction = {
        ...tx,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      };
      const updated = [transaction, ...history].slice(0, 100); // Keep last 100
      setHistory(updated);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    },
    [history],
  );

  /**
   * Add coins to the balance.
   */
  const earnCoins = useCallback(
    async (amount: number, reason: string) => {
      const newBalance = { ...balance, coins: balance.coins + amount };
      await saveBalance(newBalance);
      await addTransaction({
        type: 'earn',
        currency: 'coins',
        amount,
        reason,
      });
    },
    [balance, saveBalance, addTransaction],
  );

  /**
   * Spend coins from the balance.
   * Returns true if successful, false if insufficient funds.
   */
  const spendCoins = useCallback(
    async (amount: number, itemId: string): Promise<boolean> => {
      if (balance.coins < amount) return false;

      const newBalance = { ...balance, coins: balance.coins - amount };
      await saveBalance(newBalance);
      await addTransaction({
        type: 'spend',
        currency: 'coins',
        amount,
        reason: 'Shop purchase',
        itemId,
      });
      return true;
    },
    [balance, saveBalance, addTransaction],
  );

  /**
   * Add gems to the balance.
   */
  const earnGems = useCallback(
    async (amount: number, reason: string) => {
      const newBalance = { ...balance, gems: balance.gems + amount };
      await saveBalance(newBalance);
      await addTransaction({
        type: 'earn',
        currency: 'gems',
        amount,
        reason,
      });
    },
    [balance, saveBalance, addTransaction],
  );

  /**
   * Spend gems from the balance.
   * Returns true if successful, false if insufficient funds.
   */
  const spendGems = useCallback(
    async (amount: number, itemId: string): Promise<boolean> => {
      if (balance.gems < amount) return false;

      const newBalance = { ...balance, gems: balance.gems - amount };
      await saveBalance(newBalance);
      await addTransaction({
        type: 'spend',
        currency: 'gems',
        amount,
        reason: 'Shop purchase',
        itemId,
      });
      return true;
    },
    [balance, saveBalance, addTransaction],
  );

  /**
   * Check if the user can afford a purchase.
   */
  const canAfford = useCallback(
    (currency: 'coins' | 'gems', amount: number): boolean => {
      return balance[currency] >= amount;
    },
    [balance],
  );

  return {
    coins: balance.coins,
    gems: balance.gems,
    loading,
    history,
    earnCoins,
    spendCoins,
    earnGems,
    spendGems,
    canAfford,
  };
}
