import * as migration_20261211_190500_initial from './20261211_190500_initial';

export const migrations = [
  {
    up: migration_20261211_190500_initial.up,
    down: migration_20261211_190500_initial.down,
    name: '20261211_190500_initial'
  },
];
