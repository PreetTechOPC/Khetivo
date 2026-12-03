const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Expo config plugin to remove FOREGROUND_SERVICE_REMOTE_MESSAGING permission
 * and io.appwrite.reactnative.services.PushService (remoteMessaging) added by
 * react-native-appwrite, which Khetivo does not use.
 */
module.exports = function withRemoveRemoteMessaging(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    // Ensure xmlns:tools is declared on <manifest>
    manifest.$ = manifest.$ || {};
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }

    // Remove FOREGROUND_SERVICE_REMOTE_MESSAGING permission via manifest merger
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const permName = 'android.permission.FOREGROUND_SERVICE_REMOTE_MESSAGING';
    const hasPerm = manifest['uses-permission'].some(
      (p) => p.$ && p.$['android:name'] === permName
    );
    if (!hasPerm) {
      manifest['uses-permission'].push({
        $: {
          'android:name': permName,
          'tools:node': 'remove',
        },
      });
    }

    // Remove io.appwrite.reactnative.services.PushService (foregroundServiceType="remoteMessaging")
    const application = manifest.application && manifest.application[0];
    if (application) {
      application.service = application.service || [];
      const serviceName = 'io.appwrite.reactnative.services.PushService';
      const hasService = application.service.some(
        (s) => s.$ && s.$['android:name'] === serviceName
      );
      if (!hasService) {
        application.service.push({
          $: {
            'android:name': serviceName,
            'tools:node': 'remove',
          },
        });
      }
    }

    return modConfig;
  });
};
