// Deploys only this app; never changes the shared plan or its other apps.
param appName string
param planResourceGroup string
param planName string
param location string = 'westeurope'

resource plan 'Microsoft.Web/serverfarms@2024-04-01' existing = {
  name: planName
  scope: resourceGroup(planResourceGroup)
}

resource app 'Microsoft.Web/sites@2024-04-01' = {
  name: appName
  location: location
  kind: 'app,linux'
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    clientAffinityEnabled: false
    siteConfig: {
      linuxFxVersion: 'NODE|24-lts'
      appCommandLine: 'node server/index.js'
      alwaysOn: true
      ftpsState: 'Disabled'
      minTlsVersion: '1.2'
      healthCheckPath: '/health'
      appSettings: [
        { name: 'NODE_ENV', value: 'production' }
        { name: 'DATA_DIR', value: '/home/aldeia-data' }
        { name: 'SCM_DO_BUILD_DURING_DEPLOYMENT', value: 'false' }
        { name: 'WEBSITES_ENABLE_APP_SERVICE_STORAGE', value: 'true' }
      ]
    }
  }
}
output url string = 'https://${app.properties.defaultHostName}'
