module.exports = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.(ts|tsx)$': ['babel-jest', { presets: ['@babel/preset-env', '@babel/preset-react', '@babel/preset-typescript'] }],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  testMatch: ['**/__tests__/**/*.test.(ts|tsx)'],
  moduleNameMapper: {
    '^@mafia-after-dark/shared$': '<rootDir>/../../packages/shared/src/index.ts',
    '^@mafia-after-dark/game-engine$': '<rootDir>/../../packages/game-engine/src/index.ts',
  },
};
