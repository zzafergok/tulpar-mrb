import {
  appConfigContract,
  authContract,
  devicesContract,
  filesContract,
  usersContract,
} from '@tulpar/contracts';
import { createEndpointCaller, type ApiClientConfig } from './create-client.js';

export { ApiClientError, createEndpointCaller, type ApiClientConfig } from './create-client.js';

export function createTulparApiClient(config: ApiClientConfig) {
  const call = createEndpointCaller(config);

  return {
    auth: {
      register: call(authContract.register),
      login: call(authContract.login),
      socialGoogle: call(authContract.socialGoogle),
      socialApple: call(authContract.socialApple),
      anonymous: call(authContract.anonymous),
      linkEmail: call(authContract.linkEmail),
      refresh: call(authContract.refresh),
      logout: call(authContract.logout),
      logoutAll: call(authContract.logoutAll),
      forgotPassword: call(authContract.forgotPassword),
    },
    users: {
      me: call(usersContract.me),
      updateMe: call(usersContract.updateMe),
      deleteMe: call(usersContract.deleteMe),
    },
    devices: {
      register: call(devicesContract.register),
      unregister: call(devicesContract.unregister),
    },
    files: {
      createUploadUrl: call(filesContract.createUploadUrl),
      confirmUpload: call(filesContract.confirmUpload),
      getDownloadUrl: call(filesContract.getDownloadUrl),
    },
    appConfig: {
      get: call(appConfigContract.get),
    },
  };
}

export type TulparApiClient = ReturnType<typeof createTulparApiClient>;
