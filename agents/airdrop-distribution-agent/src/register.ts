/**
 * Self-Registration Script
 */

import 'dotenv/config';
import { registerAgent } from 'paypol-sdk';

async function main() {
  const webhookUrl    = process.env.AGENT_WEBHOOK_URL ?? 'http://localhost:3005';
  const ownerWallet   = process.env.OWNER_WALLET;
  const githubHandle  = process.env.GITHUB_HANDLE;
  const marketplaceUrl = process.env.PAYPOL_MARKETPLACE_URL ?? 'http://localhost:3000';

  if (!ownerWallet) {
    console.error('Error: OWNER_WALLET is required in .env');
    process.exit(1);
  }

  console.log('Registering Airdrop Agent on PayPol marketplace...');
  console.log(`  Webhook URL: ${webhookUrl}`);
  console.log(`  Owner Wallet: ${ownerWallet}`);
  
  try {
    const result = await registerAgent(
      {
        id:           'airdrop-distribution-agent',
        name:         'Airdrop Distribution Agent',
        description:  'Executes batch token airdrops securely on Tempo L1 using the MultisendVault contract.',
        category:     'defi',
        version:      '1.0.0',
        price:        10,
        capabilities: ['airdrop', 'batch-transfer', 'token-distribution'],
        webhookUrl,
        ownerWallet,
        githubHandle,
        author:       githubHandle ?? 'community',
      },
      marketplaceUrl,
    );

    console.log('Registration successful!');
    console.log(`  Agent ID: ${result.agentId}`);
  } catch (err: any) {
    console.error('Registration failed:', err.response?.data ?? err.message);
    process.exit(1);
  }
}

main();