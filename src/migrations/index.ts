import * as migration_20261211_190500_initial from './20261211_190500_initial';
import * as migration_20261211_194507_client_features from './20261211_194507_client_features';

export const migrations = [
  {
    up: migration_20261211_190500_initial.up,
    down: migration_20261211_190500_initial.down,
    name: '20261211_190500_initial',
  },
  {
    up: migration_20261211_194507_client_features.up,
    down: migration_20261211_194507_client_features.down,
    name: '20261211_194507_client_features'
  },
];
