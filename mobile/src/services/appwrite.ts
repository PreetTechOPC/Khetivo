import 'react-native-url-polyfill/auto';
import {
  Client,
  Account,
  Databases,
  Storage,
  ID,
  Query,
  OAuthProvider,
} from 'react-native-appwrite';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { Platform } from 'react-native';
import { APPWRITE_CONFIG } from './appwriteConfig';
import { Farm, Crop, Task, InventoryItem, MandiRate } from '../data/mockData';

// Initialize WebBrowser auth session handler
WebBrowser.maybeCompleteAuthSession();

// Initialize Appwrite Client
const client = new Client();
client
  .setEndpoint(APPWRITE_CONFIG.ENDPOINT)
  .setProject(APPWRITE_CONFIG.PROJECT_ID);

if (Platform.OS !== 'web') {
  client.setPlatform('com.khetivo.app');
}

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
export { ID, Query, OAuthProvider, client };

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  role?: string;
}

// =============================================================================
// AUTHENTICATION SERVICES
// =============================================================================

/**
 * Perform Google OAuth login using Appwrite and Expo WebBrowser
 */
export async function loginWithGoogle(): Promise<AppUser | null> {
  try {
    const callbackScheme = `appwrite-callback-${APPWRITE_CONFIG.PROJECT_ID}`;
    const redirectUrl = Platform.OS === 'web'
      ? makeRedirectUri({ preferLocalhost: true })
      : `${callbackScheme}://auth`;

    const tokenUrl = account.createOAuth2Token(
      OAuthProvider.Google,
      redirectUrl,
      redirectUrl
    );

    if (!tokenUrl) {
      throw new Error('Failed to generate Google OAuth URL from Appwrite.');
    }

    const tokenUrlStr = tokenUrl.toString();
    const authResult = await WebBrowser.openAuthSessionAsync(
      tokenUrlStr,
      redirectUrl
    );

    if (authResult.type !== 'success' || !authResult.url) {
      return null;
    }

    // Resilient parameter extraction across native URL formats
    let secret: string | null = null;
    let userId: string | null = null;

    try {
      const responseUrl = new URL(authResult.url);
      secret = responseUrl.searchParams.get('secret');
      userId = responseUrl.searchParams.get('userId');
    } catch {
      // Fallback for custom schemes if URL constructor fails
      const secretMatch = authResult.url.match(/[?&]secret=([^&#]+)/);
      const userMatch = authResult.url.match(/[?&]userId=([^&#]+)/);
      if (secretMatch) secret = decodeURIComponent(secretMatch[1]);
      if (userMatch) userId = decodeURIComponent(userMatch[1]);
    }

    if (!secret || !userId) {
      throw new Error('Authentication callback missing userId or secret parameter.');
    }

    // Delete any stale existing session first to avoid session conflicts
    try {
      await account.deleteSession('current');
    } catch {
      // Ignore if no active session
    }

    await account.createSession(userId, secret);
    const currentAccount = await account.get();

    const appUser: AppUser = {
      id: currentAccount.$id,
      name: currentAccount.name || (currentAccount.email ? currentAccount.email.split('@')[0] : 'Kisan Farmer'),
      email: currentAccount.email,
      phone: currentAccount.phone || undefined,
    };

    // User profile sync
    try {
      const existing = await databases.listDocuments(
        APPWRITE_CONFIG.DATABASE_ID,
        APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
        [Query.equal('userId', currentAccount.$id)]
      );
      if (existing.total === 0) {
        await databases.createDocument(
          APPWRITE_CONFIG.DATABASE_ID,
          APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
          ID.unique(),
          {
            userId: currentAccount.$id,
            name: appUser.name,
            phone: appUser.phone || '+91 98000-00000',
            email: appUser.email || '',
            role: 'farmer',
            district: 'Ludhiana',
            state: 'Punjab',
            measurementUnit: 'Acres',
            preferredLanguage: 'en',
            offlineSync: true,
            motorAutomation: true,
          }
        );
      }
    } catch (profileErr) {
      console.warn('User profile sync notice:', profileErr);
    }

    return appUser;
  } catch (error: any) {
    console.error('Appwrite Google Sign-In Error:', error);
    throw error;
  }
}

/**
 * Retrieve the currently logged in Appwrite user (if session exists)
 */
export async function getCurrentUser(): Promise<AppUser | null> {
  try {
    const currentAccount = await account.get();
    return {
      id: currentAccount.$id,
      name: currentAccount.name || (currentAccount.email ? currentAccount.email.split('@')[0] : 'Kisan Farmer'),
      email: currentAccount.email,
      phone: currentAccount.phone || undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Terminate current Appwrite session
 */
export async function logout(): Promise<void> {
  try {
    await account.deleteSession('current');
  } catch (err) {
    console.warn('Logout notice:', err);
  }
}

/**
 * Sign in with Email and Password using Appwrite
 */
export async function loginWithEmail(email: string, password: string): Promise<AppUser> {
  try {
    await account.deleteSession('current');
  } catch {
    // Ignore if no active session
  }

  await account.createEmailPasswordSession(email, password);
  const currentAccount = await account.get();
  return {
    id: currentAccount.$id,
    name: currentAccount.name || email.split('@')[0],
    email: currentAccount.email,
    phone: currentAccount.phone || undefined,
  };
}

/**
 * Register a new user with Email and Password using Appwrite
 */
export async function registerWithEmail(
  email: string,
  password: string,
  name: string,
  phone?: string
): Promise<AppUser> {
  const newId = ID.unique();
  await account.create(newId, email, password, name);
  await account.createEmailPasswordSession(email, password);
  const currentAccount = await account.get();

  try {
    await databases.createDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
      ID.unique(),
      {
        userId: currentAccount.$id,
        name: name,
        phone: phone || '+91 98000-00000',
        email: email,
        role: 'farmer',
        district: 'Ludhiana',
        state: 'Punjab',
        measurementUnit: 'Acres',
        preferredLanguage: 'en',
        offlineSync: true,
        motorAutomation: true,
      }
    );
  } catch (profileErr) {
    console.warn('Profile sync notice on register:', profileErr);
  }

  // Dispatch Welcome Email via custom email API
  try {
    const webEndpoint =
      Platform.OS === 'android'
        ? 'http://10.0.2.2:3000/api/email'
        : 'http://localhost:3000/api/email';

    fetch(webEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'welcome',
        payload: {
          toEmail: email,
          farmerName: name,
          farmerId: `KHET-${(phone || currentAccount.$id).replace(/\D/g, '').slice(-5)}`,
          phone: phone,
        },
      }),
    }).catch(() => {});
  } catch {}

  return {
    id: currentAccount.$id,
    name: currentAccount.name || name,
    email: currentAccount.email,
    phone: phone || currentAccount.phone || undefined,
  };
}

// Secret key used strictly for authenticated account operations against Appwrite REST API
const APPWRITE_SECRET_KEY =
  'standard_f4c0f7c11d209a902f26530bd390f6e2b95f5e00d0c342e3743bd5894a037cf4a0240aff3174e76532fa2d84c3deaf310860fe17318d8dd1805664287c3f32dc125a4ae0ad4323ae976af5b92728f99e4c82cce64ff21e92a2538f8b56238950719542c0727c47c38682ff4f9ab0b6035da221c41a94cb4e8025451254a7ffcc';

/**
 * Send password recovery verification code (Step 1)
 * Finds user, generates 6-digit code, stores it in Appwrite DB, and dispatches recovery email.
 */
export async function sendPasswordRecoveryCode(identifier: string): Promise<{
  success: boolean;
  message: string;
  email: string;
  code?: string;
}> {
  const cleanInput = identifier.trim().toLowerCase();
  const isEmail = cleanInput.includes('@');
  const digitsOnly = cleanInput.replace(/\D/g, '');
  const isPhone = digitsOnly.length >= 10;
  const cleanPhone = isPhone ? digitsOnly.slice(-10) : '';

  let userEmail = isEmail ? cleanInput : '';
  let farmerName = 'Valued Farmer';
  let matchedUserId = '';

  // 1. Search in user_profiles collection
  try {
    const queries = [];
    if (isEmail) {
      queries.push(Query.equal('email', cleanInput));
    } else if (cleanPhone) {
      queries.push(Query.equal('phone', cleanPhone));
    }

    if (queries.length > 0) {
      const found = await databases.listDocuments(
        APPWRITE_CONFIG.DATABASE_ID,
        APPWRITE_CONFIG.COLLECTIONS.USER_PROFILES,
        queries
      );
      if (found.total > 0) {
        const doc: any = found.documents[0];
        userEmail = doc.email || userEmail;
        farmerName = doc.name || farmerName;
        matchedUserId = doc.userId || doc.$id || '';
      }
    }
  } catch (err) {
    console.warn('Profile search notice:', err);
  }

  // 2. If no profile found but input is email, look up directly via Appwrite Users API
  if (!matchedUserId && userEmail) {
    try {
      const resp = await fetch(
        `${APPWRITE_CONFIG.ENDPOINT}/users?search=${encodeURIComponent(userEmail)}`,
        {
          headers: {
            'X-Appwrite-Project': APPWRITE_CONFIG.PROJECT_ID,
            'X-Appwrite-Key': APPWRITE_SECRET_KEY,
          },
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const found = data.users?.find(
          (u: any) => u.email?.toLowerCase() === userEmail.toLowerCase()
        );
        if (found) {
          matchedUserId = found.$id;
          farmerName = found.name || farmerName;
        }
      }
    } catch (usersErr) {
      console.warn('Users API search notice:', usersErr);
    }
  }

  if (!userEmail) {
    throw new Error(
      'No account found matching this mobile or email. Please check your details or sign up.'
    );
  }

  // 3. Generate 6-digit verification code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 mins validity

  // 4. Save code in Appwrite database collection (password_recovery_codes)
  try {
    await databases.createDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.PASSWORD_RECOVERY_CODES,
      ID.unique(),
      {
        email: userEmail,
        code: code,
        userId: matchedUserId,
        farmerName: farmerName,
        expiresAt: expiresAt,
      }
    );
  } catch (dbErr) {
    console.warn('Save recovery code notice:', dbErr);
  }

  // 5. Trigger email dispatch via custom API or Appwrite native recovery
  try {
    const endpoints = [
      'https://khetivo.com/api/auth/forgot-password',
      Platform.OS === 'android' ? 'http://10.0.2.2:3000/api/auth/forgot-password' : 'http://localhost:3000/api/auth/forgot-password',
    ];

    for (const ep of endpoints) {
      try {
        const apiResp = await fetch(ep, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: userEmail }),
        });
        if (apiResp.ok) break;
      } catch {}
    }
  } catch {}

  // Native Appwrite recovery trigger (sends official password recovery email as well)
  try {
    await account.createRecovery(userEmail, 'http://localhost:3000/reset-password');
  } catch (appwriteRecErr) {
    console.warn('Appwrite createRecovery fallback notice:', appwriteRecErr);
  }

  return {
    success: true,
    message: `A 6-digit verification code has been sent to ${userEmail}.`,
    email: userEmail,
    code,
  };
}

/**
 * Verify 6-digit recovery code (Step 2)
 */
export async function verifyPasswordRecoveryCode(
  email: string,
  code: string
): Promise<{ success: boolean; message: string; userId?: string; docId?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  const found = await databases.listDocuments(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.PASSWORD_RECOVERY_CODES,
    [
      Query.equal('email', cleanEmail),
      Query.equal('code', cleanCode),
      Query.orderDesc('$createdAt'),
      Query.limit(1),
    ]
  );

  if (found.total === 0) {
    throw new Error('Invalid verification code. Please check the code sent to your email.');
  }

  const doc: any = found.documents[0];
  if (doc.expiresAt && doc.expiresAt < Date.now()) {
    throw new Error('This verification code has expired. Please request a new code.');
  }

  return {
    success: true,
    message: 'Code verified successfully! Enter your new password below.',
    userId: doc.userId,
    docId: doc.$id,
  };
}

/**
 * Update user password after code verification (Step 3)
 */
export async function updatePasswordWithCode(
  email: string,
  code: string,
  newPassword: string,
  userId?: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }

  // 1. Verify code one last time to prevent tampering
  const verification = await verifyPasswordRecoveryCode(cleanEmail, cleanCode);
  const targetUserId = userId || verification.userId;

  let resolvedUserId = targetUserId;

  // 2. If userId is not stored, resolve user by email
  if (!resolvedUserId) {
    try {
      const resp = await fetch(
        `${APPWRITE_CONFIG.ENDPOINT}/users?search=${encodeURIComponent(cleanEmail)}`,
        {
          headers: {
            'X-Appwrite-Project': APPWRITE_CONFIG.PROJECT_ID,
            'X-Appwrite-Key': APPWRITE_SECRET_KEY,
          },
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const found = data.users?.find(
          (u: any) => u.email?.toLowerCase() === cleanEmail
        );
        if (found) resolvedUserId = found.$id;
      }
    } catch (uErr) {
      console.warn('Resolve user notice:', uErr);
    }
  }

  if (!resolvedUserId) {
    throw new Error('Could not identify user account. Please contact support.');
  }

  // 3. Update password in Appwrite Users via Admin API
  const patchResp = await fetch(
    `${APPWRITE_CONFIG.ENDPOINT}/users/${resolvedUserId}/password`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Appwrite-Project': APPWRITE_CONFIG.PROJECT_ID,
        'X-Appwrite-Key': APPWRITE_SECRET_KEY,
      },
      body: JSON.stringify({ password: newPassword }),
    }
  );

  if (!patchResp.ok) {
    const errData = await patchResp.json().catch(() => ({}));
    throw new Error(errData.message || 'Failed to update password. Please try again.');
  }

  // 4. Clean up used recovery code
  if (verification.docId) {
    try {
      await databases.deleteDocument(
        APPWRITE_CONFIG.DATABASE_ID,
        APPWRITE_CONFIG.COLLECTIONS.PASSWORD_RECOVERY_CODES,
        verification.docId
      );
    } catch {}
  }
}

/**
 * Legacy wrapper for backward compatibility
 */
export async function sendPasswordRecovery(email: string): Promise<void> {
  await sendPasswordRecoveryCode(email);
}

// =============================================================================
// DATABASE SERVICES (FARMS, CROPS, TASKS, INVENTORY, FINANCIALS)
// =============================================================================

/**
 * Fetch all farms for the current farmer from Appwrite Database
 */
export async function fetchFarmsFromDB(userId?: string): Promise<Farm[]> {
  try {
    const queries: string[] = [Query.limit(50)];
    if (userId) {
      queries.push(Query.equal('userId', userId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.FARMS,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      name: doc.name || 'My Farm',
      address: doc.address || '',
      district: doc.district || 'Punjab',
      state: doc.state || 'Punjab',
      pinCode: doc.pinCode || '',
      totalArea: Number(doc.totalArea) || 1,
      areaUnit: doc.areaUnit || 'Acres',
      soilType: doc.soilType || 'Alluvial Loam',
      irrigationType: doc.irrigationType || 'Tubewell',
      waterSource: doc.waterSource || 'Groundwater',
      cropTemplate: doc.cropTemplate || '',
      crops: [],
    }));
  } catch (error) {
    console.warn('[Appwrite fetchFarms Error]:', error);
    return [];
  }
}

/**
 * Create a new Farm in Appwrite Database
 */
export async function createFarmInDB(farm: Partial<Farm>, userId: string): Promise<Farm> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.FARMS,
    ID.unique(),
    {
      userId,
      name: farm.name || 'New Farm',
      address: farm.address || '',
      district: farm.district || 'Ludhiana',
      state: farm.state || 'Punjab',
      pinCode: farm.pinCode || '',
      totalArea: Number(farm.totalArea) || 10,
      areaUnit: farm.areaUnit || 'Acres',
      ownership: 'Owned',
      soilType: farm.soilType || 'Alluvial Loam',
      irrigationType: farm.irrigationType || 'Drip Irrigation',
      waterSource: farm.waterSource || 'Borewell',
      cropTemplate: farm.cropTemplate || '',
      isArchived: false,
    }
  );

  return {
    id: doc.$id,
    name: doc.name,
    address: doc.address,
    district: doc.district,
    state: doc.state,
    pinCode: doc.pinCode,
    totalArea: Number(doc.totalArea),
    areaUnit: doc.areaUnit,
    soilType: doc.soilType,
    irrigationType: doc.irrigationType,
    waterSource: doc.waterSource,
    cropTemplate: doc.cropTemplate,
    crops: [],
  };
}

/**
 * Fetch Crops from Appwrite Database
 */
export async function fetchCropsFromDB(farmId?: string): Promise<Crop[]> {
  try {
    const queries: string[] = [Query.limit(50)];
    if (farmId) {
      queries.push(Query.equal('farmId', farmId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.FARM_CROPS,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      name: doc.cropName || doc.name || 'Crop',
      variety: doc.variety || '',
      area: Number(doc.area) || 0,
      areaUnit: doc.areaUnit || 'Acres',
      season: doc.season || 'Rabi',
      stage: doc.stage || 'Sprouting',
      stageStep: Number(doc.stageStep) || 1,
      currentDay: Number(doc.currentDay) || 1,
      totalDays: Number(doc.totalDays) || 95,
      health: doc.health || 'Optimal',
      sownDate: doc.sownDate || '',
      nextMilestone: doc.nextMilestone || '',
      harvestDate: doc.harvestDate || '',
      color: doc.color || '#278449',
      lowMoistureAlert: Number(doc.lowMoistureAlert) || 30,
      currentMoisture: Number(doc.currentMoisture) || 35,
      dos: doc.dos ? (typeof doc.dos === 'string' ? JSON.parse(doc.dos) : doc.dos) : [],
      donts: doc.donts ? (typeof doc.donts === 'string' ? JSON.parse(doc.donts) : doc.donts) : [],
      diseases: doc.diseases || '',
      sprayGuide: doc.sprayGuide || '',
    }));
  } catch (error) {
    console.warn('[Appwrite fetchCrops Error]:', error);
    return [];
  }
}

/**
 * Create Crop in Appwrite Database
 */
export async function createCropInDB(crop: any, userId?: string): Promise<Crop> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.FARM_CROPS,
    ID.unique(),
    {
      farmId: crop.farmId || 'default_farm',
      userId: userId || 'usr_default_farmer',
      name: crop.name,
      cropName: crop.name,
      variety: crop.variety || 'Standard',
      area: Number(crop.area) || 1,
      areaUnit: crop.areaUnit || 'Acres',
      season: crop.season || 'Rabi',
      stage: crop.stage || 'Sowing & Germination',
      stageStep: Number(crop.stageStep) || 1,
      currentDay: Number(crop.currentDay) || 1,
      totalDays: Number(crop.totalDays) || 95,
      health: crop.health || 'Optimal',
      sownDate: crop.sownDate || new Date().toISOString(),
      harvestDate: crop.harvestDate || new Date().toISOString(),
      nextMilestone: crop.nextMilestone || '',
      color: crop.color || '#278449',
      currentMoisture: 35,
      lowMoistureAlert: 30,
    }
  );

  return {
    id: doc.$id,
    name: doc.name,
    variety: doc.variety,
    area: doc.area,
    areaUnit: doc.areaUnit,
    season: doc.season,
    stage: doc.stage,
    stageStep: doc.stageStep,
    currentDay: doc.currentDay,
    totalDays: doc.totalDays,
    health: doc.health,
    sownDate: doc.sownDate,
    nextMilestone: doc.nextMilestone,
    harvestDate: doc.harvestDate,
    color: doc.color,
    lowMoistureAlert: doc.lowMoistureAlert,
    currentMoisture: doc.currentMoisture,
    dos: [],
    donts: [],
    diseases: '',
    sprayGuide: '',
  };
}

/**
 * Fetch Inventory Items from Appwrite Database
 */
export async function fetchInventoryFromDB(farmId?: string): Promise<InventoryItem[]> {
  try {
    const queries: string[] = [Query.limit(50)];
    if (farmId) {
      queries.push(Query.equal('farmId', farmId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.INVENTORY_ITEMS,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      farmId: doc.farmId,
      farmName: doc.farmName,
      storeId: doc.storeId,
      storeName: doc.storeName || 'Main Store',
      name: doc.name || '',
      category: doc.category || 'Input',
      batchNumber: doc.batchNumber,
      purchasedDate: doc.purchasedDate,
      expiryDate: doc.expiryDate,
      quantity: Number(doc.quantity) || 0,
      unit: doc.unit || 'kg',
      rate: Number(doc.rate) || 0,
      lowStockThreshold: Number(doc.lowStockThreshold) || 10,
    }));
  } catch (error) {
    console.warn('[Appwrite fetchInventory Error]:', error);
    return [];
  }
}

/**
 * Fetch Financial Transactions from Appwrite Database
 */
export async function fetchTransactionsFromDB(farmId?: string): Promise<any[]> {
  try {
    const queries: string[] = [Query.limit(50)];
    if (farmId) {
      queries.push(Query.equal('farmId', farmId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.FINANCIAL_TRANSACTIONS,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      type: doc.type,
      title: doc.title,
      category: doc.category,
      amount: Number(doc.amount) || 0,
      date: doc.date,
      farmId: doc.farmId,
      farmName: doc.farmName,
      crop: doc.crop,
      quantity: doc.quantity,
      status: doc.status,
      reference: doc.reference,
      notes: doc.notes,
    }));
  } catch (error) {
    console.warn('[Appwrite fetchTransactions Error]:', error);
    return [];
  }
}

/**
 * Create a new Financial Transaction in Appwrite Database
 */
export async function createTransactionInDB(transaction: any, userId: string): Promise<any> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.FINANCIAL_TRANSACTIONS,
    ID.unique(),
    {
      userId,
      type: transaction.type,
      title: transaction.title,
      category: transaction.category,
      amount: Number(transaction.amount) || 0,
      date: transaction.date || new Date().toISOString().split('T')[0],
      farmId: transaction.farmId || '',
      farmName: transaction.farmName || '',
      crop: transaction.crop || '',
      quantity: transaction.quantity || '',
      status: transaction.status || 'Recorded (Internal Log)',
      reference: transaction.reference || '',
      notes: transaction.notes || '',
    }
  );

  return {
    id: doc.$id,
    type: doc.type,
    title: doc.title,
    category: doc.category,
    amount: Number(doc.amount),
    date: doc.date,
    farmId: doc.farmId,
    farmName: doc.farmName,
    crop: doc.crop,
    quantity: doc.quantity,
    status: doc.status,
    reference: doc.reference,
    notes: doc.notes,
  };
}

/**
 * Delete a Financial Transaction from Appwrite Database
 */
export async function deleteTransactionInDB(id: string): Promise<boolean> {
  try {
    await databases.deleteDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.FINANCIAL_TRANSACTIONS,
      id
    );
    return true;
  } catch (error) {
    console.error('[Appwrite deleteTransactionInDB Error]:', error);
    return false;
  }
}

/**
 * Fetch Tasks from Appwrite Database
 */
export async function fetchTasksFromDB(farmId?: string): Promise<Task[]> {
  try {
    const queries: string[] = [Query.limit(50)];
    if (farmId) {
      queries.push(Query.equal('farmId', farmId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.TASKS,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      farmId: doc.farmId,
      farmName: doc.farmName || 'Khetivo Green Acres',
      title: doc.title,
      category: doc.category || 'General',
      priority: doc.priority || 'Medium',
      status: doc.status || 'To Do',
      dueDate: doc.dueDate,
      assignedTo: doc.assignedTo || 'Harpreet Singh',
      zone: doc.zone,
      crop: doc.crop,
      instructions: doc.instructions,
      description: doc.description,
      completedDate: doc.completedDate,
    }));
  } catch (error) {
    console.warn('[Appwrite fetchTasks Error]:', error);
    return [];
  }
}

/**
 * Create a Task in Appwrite Database
 */
export async function createTaskInDB(task: Partial<Task>, userId?: string): Promise<Task> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.TASKS,
    ID.unique(),
    {
      farmId: task.farmId || 'default_farm',
      userId: userId || 'usr_default_farmer',
      title: task.title || 'Untitled Task',
      category: task.category || 'General',
      priority: task.priority || 'Medium',
      status: task.status || 'To Do',
      dueDate: task.dueDate || new Date().toISOString(),
      assignedTo: task.assignedTo || 'Harpreet Singh',
      zone: task.zone || '',
      crop: task.crop || '',
      instructions: task.instructions || '',
      description: task.description || '',
    }
  );

  return {
    id: doc.$id,
    farmId: doc.farmId,
    farmName: task.farmName || 'Khetivo Farm',
    title: doc.title,
    category: doc.category,
    priority: doc.priority,
    status: doc.status,
    dueDate: doc.dueDate,
    assignedTo: doc.assignedTo,
    zone: doc.zone,
    crop: doc.crop,
    instructions: doc.instructions,
    description: doc.description,
  };
}

/**
 * Update Task Status in Appwrite Database
 */
export async function updateTaskStatusInDB(taskId: string, status: 'To Do' | 'In Progress' | 'Completed'): Promise<void> {
  try {
    await databases.updateDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.TASKS,
      taskId,
      {
        status,
        ...(status === 'Completed' ? { completedDate: new Date().toISOString() } : {}),
      }
    );
  } catch (error) {
    console.warn('[Appwrite updateTaskStatus Error]:', error);
  }
}

/**
 * Delete a Task in Appwrite Database
 */
export async function deleteTaskInDB(taskId: string): Promise<void> {
  try {
    await databases.deleteDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.TASKS,
      taskId
    );
  } catch (error) {
    console.warn('[Appwrite deleteTask Error]:', error);
  }
}

/**
 * Create an Inventory Item in Appwrite Database
 */
export async function createInventoryItemInDB(item: Partial<InventoryItem>, userId?: string): Promise<InventoryItem> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.INVENTORY_ITEMS,
    ID.unique(),
    {
      farmId: item.farmId || 'default_farm',
      storeId: item.storeId || 'store_main',
      userId: userId || 'usr_default_farmer',
      name: item.name || 'Item',
      category: item.category || 'General',
      batchNumber: item.batchNumber || `BAT-${Date.now().toString().slice(-5)}`,
      purchasedDate: item.purchasedDate || new Date().toISOString(),
      expiryDate: item.expiryDate || new Date().toISOString(),
      quantity: Number(item.quantity) || 0,
      unit: item.unit || 'kg',
      rate: Number(item.rate) || 0,
      lowStockThreshold: Number(item.lowStockThreshold) || 5,
    }
  );

  return {
    id: doc.$id,
    farmId: doc.farmId,
    farmName: item.farmName || 'Khetivo Farm',
    storeId: doc.storeId,
    storeName: item.storeName || 'Main Store',
    name: doc.name,
    category: doc.category,
    batchNumber: doc.batchNumber,
    purchasedDate: doc.purchasedDate,
    expiryDate: doc.expiryDate,
    quantity: doc.quantity,
    unit: doc.unit,
    rate: doc.rate,
    lowStockThreshold: doc.lowStockThreshold,
  };
}

/**
 * Update Inventory Item Quantity in Appwrite Database
 */
export async function updateInventoryQtyInDB(itemId: string, quantity: number): Promise<void> {
  try {
    await databases.updateDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.INVENTORY_ITEMS,
      itemId,
      { quantity }
    );
  } catch (error) {
    console.warn('[Appwrite updateInventoryQty Error]:', error);
  }
}

/**
 * Delete Inventory Item from Appwrite Database
 */
export async function deleteInventoryItemInDB(itemId: string): Promise<void> {
  try {
    await databases.deleteDocument(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.INVENTORY_ITEMS,
      itemId
    );
  } catch (error) {
    console.warn('[Appwrite deleteInventoryItem Error]:', error);
  }
}

/**
 * Fetch Equipment from Appwrite Database
 */
export async function fetchEquipmentFromDB(farmId?: string): Promise<any[]> {
  try {
    const queries: string[] = [Query.limit(50)];
    if (farmId) {
      queries.push(Query.equal('farmId', farmId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.EQUIPMENT,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      name: doc.name || 'Equipment',
      model: doc.model || '',
      category: doc.category || 'Tractor',
      hoursRun: Number(doc.runtimeHours) || 0,
      nextServiceHours: Number(doc.nextServiceHours) || 250,
      status: doc.status || 'Operational',
      fuelLevel: Number(doc.fuelLevel) || 80,
      operator: doc.operator || 'Operator',
      fuelEfficiency: doc.fuelEfficiency || '4.0 L/hr',
      nextServiceDate: doc.nextServiceDate || '',
      farm: doc.farmName || 'Khetivo Farm',
    }));
  } catch (error) {
    console.warn('[Appwrite fetchEquipment Error]:', error);
    return [];
  }
}

/**
 * Create Equipment in Appwrite Database
 */
export async function createEquipmentInDB(eq: any, userId?: string): Promise<any> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.EQUIPMENT,
    ID.unique(),
    {
      farmId: eq.farmId || 'default_farm',
      userId: userId || 'usr_default_farmer',
      name: eq.name,
      category: eq.category || 'Tractor',
      model: eq.model || 'Standard',
      operator: eq.operator || 'Operator',
      status: eq.status || 'Operational',
      runtimeHours: Number(eq.hoursRun) || 0,
      nextServiceHours: Number(eq.nextServiceHours) || 250,
      fuelLevel: Number(eq.fuelLevel) || 100,
      fuelEfficiency: eq.fuelEfficiency || '4.0 L/hr',
      lastServiceDate: new Date().toISOString(),
      nextServiceDate: eq.nextServiceDate || new Date().toISOString(),
    }
  );

  return {
    id: doc.$id,
    name: doc.name,
    category: doc.category,
    model: doc.model,
    operator: doc.operator,
    status: doc.status,
    hoursRun: doc.runtimeHours,
    nextServiceHours: doc.nextServiceHours,
    fuelLevel: doc.fuelLevel,
    fuelEfficiency: doc.fuelEfficiency,
    nextServiceDate: doc.nextServiceDate,
  };
}

/**
 * Fetch Team Members from Appwrite Database
 */
export async function fetchTeamFromDB(farmId?: string): Promise<any[]> {
  try {
    const queries: string[] = [Query.limit(50)];
    if (farmId) {
      queries.push(Query.equal('farmId', farmId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.TEAM_MEMBERS,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      name: doc.name || 'Worker',
      role: doc.designationTitle || doc.roleCategory || 'Worker',
      phone: doc.phone || '+91 98000-00000',
      assignedParcels: doc.assignedParcels || 'All Holdings',
      status: doc.status === 'Active' ? 'On Duty' : 'Off Duty',
    }));
  } catch (error) {
    console.warn('[Appwrite fetchTeam Error]:', error);
    return [];
  }
}

/**
 * Create Team Member in Appwrite Database
 */
export async function createTeamMemberInDB(member: any, userId?: string): Promise<any> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.TEAM_MEMBERS,
    ID.unique(),
    {
      farmId: member.farmId || 'default_farm',
      userId: userId || 'usr_default_farmer',
      name: member.name,
      phone: member.phone || '+91 98000-00000',
      roleCategory: 'worker',
      designationTitle: member.role || 'Field Worker',
      status: member.status === 'Off Duty' ? 'Inactive' : 'Active',
      joinedDate: new Date().toISOString(),
    }
  );

  return {
    id: doc.$id,
    name: doc.name,
    role: doc.designationTitle,
    phone: doc.phone,
    assignedParcels: member.assignedParcels || 'All Holdings',
    status: doc.status === 'Active' ? 'On Duty' : 'Off Duty',
  };
}

/**
 * Fetch Advisories from Appwrite Database
 */
export async function fetchAdvisoriesFromDB(): Promise<any[]> {
  try {
    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.ADVISORIES,
      [Query.limit(50), Query.orderDesc('$createdAt')]
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      title: doc.title || 'Advisory',
      category: doc.category || 'Pest & Disease Alert',
      priority: doc.priority || 'High',
      targetCrop: doc.targetCrop || 'All Crops',
      targetDistrict: doc.targetDistrict || 'All Districts',
      targetState: doc.targetState || 'Punjab',
      message: doc.message || '',
      actionPrescription: doc.actionPrescription || '',
      dispatchedAt: doc.dispatchedAt ? new Date(doc.dispatchedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Today',
      dispatchedBy: doc.dispatchedBy || 'PAU University Agronomist',
      isActive: doc.isActive !== false,
    }));
  } catch (error) {
    console.warn('[Appwrite fetchAdvisories Error]:', error);
    return [];
  }
}

/**
 * Fetch Support Tickets from Appwrite Database
 */
export async function fetchSupportTicketsFromDB(userId?: string): Promise<any[]> {
  try {
    const queries: string[] = [Query.limit(50), Query.orderDesc('$createdAt')];
    if (userId) {
      queries.push(Query.equal('userId', userId));
    }

    const res = await databases.listDocuments(
      APPWRITE_CONFIG.DATABASE_ID,
      APPWRITE_CONFIG.COLLECTIONS.SUPPORT_TICKETS,
      queries
    );

    return res.documents.map((doc: any) => ({
      id: doc.$id,
      ticketNo: doc.ticketNo || 'TKT-0000',
      subject: doc.subject || 'Support Request',
      category: doc.category || 'General Support',
      farmName: doc.farmName || 'Khetivo Farm',
      cropName: doc.cropName || 'General',
      priority: doc.priority || 'Normal',
      status: doc.status || 'Open',
      createdAt: doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recent',
      lastReply: doc.resolution || 'Waiting for specialist agronomist review.',
      assignedAgronomist: doc.assignedAgronomist || 'PAU duty agronomist',
      description: doc.description || '',
    }));
  } catch (error) {
    console.warn('[Appwrite fetchSupportTickets Error]:', error);
    return [];
  }
}

/**
 * Create Support Ticket in Appwrite Database
 */
export async function createSupportTicketInDB(ticket: any, userId?: string): Promise<any> {
  const doc = await databases.createDocument(
    APPWRITE_CONFIG.DATABASE_ID,
    APPWRITE_CONFIG.COLLECTIONS.SUPPORT_TICKETS,
    ID.unique(),
    {
      ticketNo: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: userId || 'usr_default_farmer',
      farmName: ticket.farmName || 'Khetivo Farm',
      cropName: ticket.cropName || 'General',
      subject: ticket.subject || 'Farmer Query',
      category: ticket.category || 'Crop Health & Pathology',
      priority: ticket.priority || 'Normal',
      status: 'Open',
      description: ticket.description || '',
      assignedAgronomist: 'PAU Agronomist',
    }
  );

  return {
    id: doc.$id,
    ticketNo: doc.ticketNo,
    subject: doc.subject,
    category: doc.category,
    farmName: doc.farmName,
    cropName: doc.cropName,
    priority: doc.priority,
    status: doc.status,
    createdAt: 'Just now',
    lastReply: 'Ticket registered. Duty agronomist will review within 2 hours.',
    assignedAgronomist: doc.assignedAgronomist,
    description: doc.description,
  };
}
