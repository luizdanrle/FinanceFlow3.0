
import { Transaction, BudgetLimit, DriveConfig, FinancialGoal, RecurringTransaction, UserProfile, BrandingConfig } from '../types';

// Constants
const DISCOVERY_DOCS = ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'];
const SCOPES = 'https://www.googleapis.com/auth/drive.file';
const DB_FILE_NAME = 'finance_flow_db.json';

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

export const initGoogleDrive = (config: DriveConfig, onInitComplete: (success: boolean) => void) => {
  if (!config.clientId || !config.apiKey) {
    console.warn("Missing Client ID or API Key");
    return;
  }

  const gapi = (window as any).gapi;
  const google = (window as any).google;

  if (!gapi || !google) {
    console.error("Google API scripts not loaded");
    onInitComplete(false);
    return;
  }

  gapi.load('client', async () => {
    try {
      await gapi.client.init({
        apiKey: config.apiKey,
        discoveryDocs: DISCOVERY_DOCS,
      });
      gapiInited = true;
      checkInit();
    } catch (err) {
      console.error("Error initializing GAPI client", err);
      onInitComplete(false);
    }
  });

  try {
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: config.clientId,
      scope: SCOPES,
      callback: (resp: any) => {
        if (resp.error !== undefined) {
          console.error("Auth error during silent callback", resp);
        }
      },
    });
    gisInited = true;
    checkInit();
  } catch (err) {
    console.error("Error initializing GIS client", err);
    onInitComplete(false);
  }

  function checkInit() {
    if (gapiInited && gisInited) {
      onInitComplete(true);
    }
  }
};

export const signInToGoogle = async (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (!tokenClient) {
        console.error("Token client not initialized");
        resolve(false);
        return;
    }

    tokenClient.callback = async (resp: any) => {
      if (resp.error !== undefined) {
        console.error("Auth error", resp);
        resolve(false);
        throw (resp);
      }
      resolve(true);
    };

    const gapi = (window as any).gapi;
    if (gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({prompt: 'consent'});
    } else {
      tokenClient.requestAccessToken({prompt: ''});
    }
  });
};

export const saveToDrive = async (
  transactions: Transaction[], 
  budgets: BudgetLimit[], 
  goals: FinancialGoal[],
  recurringRules: RecurringTransaction[],
  users: UserProfile[],
  branding: BrandingConfig,
  folderId: string,
  subControlData?: any // Novo parâmetro
): Promise<string> => {
  const gapi = (window as any).gapi;
  if (!gapi.client.getToken()) {
      const authed = await signInToGoogle();
      if (!authed) return "Não autenticado";
  }

  const fileContent = JSON.stringify({
    version: '1.4',
    timestamp: new Date().toISOString(),
    transactions,
    budgets,
    goals,
    recurringRules,
    users,
    branding,
    subControlData
  }, null, 2);

  const file = new Blob([fileContent], {type: 'application/json'});
  const metadata = {
    name: DB_FILE_NAME,
    mimeType: 'application/json',
    parents: folderId ? [folderId] : [] 
  };

  try {
    let query = `name = '${DB_FILE_NAME}' and trashed = false`;
    if (folderId) {
        query += ` and '${folderId}' in parents`;
    }

    const response = await gapi.client.drive.files.list({
      q: query,
      fields: 'files(id, name)',
      spaces: 'drive',
    });

    const existingFile = response.result.files[0];

    if (existingFile) {
      const updateUrl = `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=multipart`;
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify({ name: DB_FILE_NAME, mimeType: 'application/json' })], { type: 'application/json' }));
      form.append('file', file);

      await fetch(updateUrl, {
        method: 'PATCH',
        headers: new Headers({ 'Authorization': 'Bearer ' + gapi.client.getToken().access_token }),
        body: form,
      });
      return "Dados atualizados com sucesso no Drive!";
    } else {
      const accessToken = gapi.client.getToken().access_token;
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: new Headers({ 'Authorization': 'Bearer ' + accessToken }),
        body: form,
      });
      return "Arquivo criado e salvo no Drive!";
    }
  } catch (err: any) {
    console.error("Error saving to Drive", err);
    throw new Error(err.message || "Erro ao salvar no Drive");
  }
};

export const loadFromDrive = async (folderId: string): Promise<{
  transactions: Transaction[], 
  budgets: BudgetLimit[],
  goals: FinancialGoal[],
  recurringRules: RecurringTransaction[],
  users: UserProfile[],
  branding?: BrandingConfig,
  timestamp?: string,
  subControlData?: any
} | null> => {
    const gapi = (window as any).gapi;
    if (!gapi.client.getToken()) return null;

    try {
        let query = `name = '${DB_FILE_NAME}' and trashed = false`;
        if (folderId) {
            query += ` and '${folderId}' in parents`;
        }
    
        const response = await gapi.client.drive.files.list({
          q: query,
          fields: 'files(id, name)',
          spaces: 'drive',
        });
    
        const existingFile = response.result.files[0];
        if (!existingFile) return null;

        const fileResponse = await gapi.client.drive.files.get({
            fileId: existingFile.id,
            alt: 'media'
        });

        const result = fileResponse.result;
        const data = typeof result === 'string' ? JSON.parse(result) : result;
        
        if (data && data.transactions) {
            return {
                transactions: data.transactions,
                budgets: data.budgets || [],
                goals: data.goals || [],
                recurringRules: data.recurringRules || [],
                users: data.users || [],
                branding: data.branding,
                timestamp: data.timestamp,
                subControlData: data.subControlData
            };
        }
        return null;

    } catch (err) {
        console.error("Error loading from Drive", err);
        return null;
    }
};
