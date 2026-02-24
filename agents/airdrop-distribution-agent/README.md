# Airdrop Distribution Agent

This agent executes batch token airdrops securely on Tempo L1 using the PayPol `MultisendVault` contract. It fulfills the requirements for Issue #4.

## Features
- Parses JSON payloads for recipient addresses and token amounts.
- Validates addresses and amounts before execution.
- Interacts directly with the `executePublicBatch` function on the `PayPolMultisendVault` contract via ethers.js.
- Generates unique tracking Batch IDs for every airdrop run.

## Setup
1. Copy `.env.example` to `.env` and fill in your details.
2. Run `npm install`
3. Run `npm run build`
4. Start the agent: `npm run start`

## Payload Format
The agent expects a `payload` on the `/execute` endpoint matching this structure:
```json
{
  "recipients": [
    { "address": "0x123...", "amount": "1000000000000000000" },
    { "address": "0xabc...", "amount": "500000000000000000" }
  ]
}
```