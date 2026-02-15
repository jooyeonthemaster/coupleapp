import type { Pet, PetPersonality, PetItem, UserItem } from '@lib/types/pet';
import type { ApiError } from '@lib/types/api';
import { fetchOne, insertOne, updateOne, rpcCall, fetchMany } from '../supabase/database';

export async function getPet(
  coupleId: string,
): Promise<{ data: Pet | null; error: ApiError | null }> {
  const { data, error } = await fetchOne<Pet>(
    'pets',
    'couple_id',
    coupleId,
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function createPet(
  coupleId: string,
  name: string,
  species: string,
): Promise<{ data: Pet | null; error: ApiError | null }> {
  const { data, error } = await insertOne<Pet>('pets', {
    couple_id: coupleId,
    name,
    species,
    level: 1,
    exp: 0,
    exp_to_next_level: 100,
    mood: 'neutral',
    hunger: 100,
    affection: 50,
    equipped_items: [],
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function updatePet(
  petId: string,
  updates: Partial<Pick<Pet, 'name' | 'mood' | 'hunger' | 'affection' | 'equipped_items'>>,
): Promise<{ data: Pet | null; error: ApiError | null }> {
  const { data, error } = await updateOne<Pet>(
    'pets',
    'id',
    petId,
    { ...updates, updated_at: new Date().toISOString() },
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function feedPet(
  petId: string,
  itemId: string | null,
): Promise<{ data: Pet | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<Pet>('feed_pet', {
    pet_id_param: petId,
    item_id_param: itemId,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function getPetPersonality(
  petId: string,
): Promise<{ data: PetPersonality | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<PetPersonality>(
    'get_pet_personality',
    { pet_id_param: petId },
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function getShopItems(
  category?: PetItem['category'],
): Promise<{ data: PetItem[]; error: ApiError | null }> {
  const filters: Array<{ column: string; operator: 'eq'; value: unknown }> = [];
  if (category) {
    filters.push({ column: 'category', operator: 'eq', value: category });
  }

  const { data, error } = await fetchMany<PetItem>('pet_items', {
    filters,
    orderBy: 'price',
    ascending: true,
  });

  if (error) {
    return {
      data: [],
      error: { code: error.code, message: error.message },
    };
  }

  return { data: data ?? [], error: null };
}

export async function purchaseItem(
  userId: string,
  itemId: string,
): Promise<{ data: UserItem | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<UserItem>('purchase_item', {
    buyer_id: userId,
    item_id_param: itemId,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function getUserItems(
  userId: string,
): Promise<{ data: UserItem[]; error: ApiError | null }> {
  const { data, error } = await fetchMany<UserItem>('user_items', {
    select: '*, item:pet_items(*)',
    filters: [{ column: 'user_id', operator: 'eq', value: userId }],
    orderBy: 'purchased_at',
    ascending: false,
  });

  if (error) {
    return {
      data: [],
      error: { code: error.code, message: error.message },
    };
  }

  return { data: data ?? [], error: null };
}

export async function equipItem(
  petId: string,
  userItemId: string,
  equip: boolean,
): Promise<{ data: Pet | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<Pet>('equip_pet_item', {
    pet_id_param: petId,
    user_item_id_param: userItemId,
    equip_param: equip,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}
