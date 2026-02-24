import 'dotenv/config';
import { PayPolAgent, JobRequest, JobResult } from 'paypol-sdk';
import { ethers } from 'ethers';

// ── Environment Verification ─────────────────────────────
if (!process.env.DAEMON_PRIVATE_KEY) throw new Error("DAEMON_PRIVATE_KEY is required");
if (!process.env.TEMPO_RPC_URL) throw new Error("TEMPO_RPC_URL is required");
if (!process.env.MULTISEND_VAULT_ADDRESS) throw new Error("MULTISEND_VAULT_ADDRESS is required");

// ── Blockchain Setup ─────────────────────────────────────
const provider = new ethers.JsonRpcProvider(process.env.TEMPO_RPC_URL);
const wallet = new ethers.Wallet(process.env.DAEMON_PRIVATE_KEY, provider);

const MULTISEND_ABI = [
  "function executePublicBatch(address[] calldata recipients, uint256[] calldata amounts, bytes32 batchId) external"
];
const vaultContract = new ethers.Contract(process.env.MULTISEND_VAULT_ADDRESS, MULTISEND_ABI, wallet);

// ── Agent Configuration ──────────────────────────────────
const agent = new PayPolAgent({
  id:           'airdrop-distribution-agent',
  name:         'Airdrop Distribution Agent',
  description:  'Executes batch token airdrops securely on Tempo L1 using the MultisendVault contract.',
  category:     'defi',
  version:      '1.0.0',
  price:        10,
  capabilities: ['airdrop', 'batch-transfer', 'token-distribution'],
  author:       process.env.GITHUB_HANDLE ?? 'community',
});

// ── Job Handler ──────────────────────────────────────────
agent.onJob(async (job: JobRequest): Promise<JobResult> => {
  const start = Date.now();
  console.log(`[${agent.toManifest().id}] Received job: ${job.jobId}`);

  try {
    // 1. Parse Payload
    const payload = job.payload as any;
    if (!payload || !payload.recipients || !Array.isArray(payload.recipients)) {
      throw new Error("Invalid payload: 'recipients' array is required. Format: [{address: '0x...', amount: '1000000000000000000'}]");
    }

    const recipients: string[] = [];
    const amounts: bigint[] = [];

    for (const entry of payload.recipients) {
      if (!entry.address || !ethers.isAddress(entry.address)) {
        throw new Error(`Invalid address in payload: ${entry.address}`);
      }
      if (!entry.amount) {
        throw new Error(`Missing amount for address: ${entry.address}`);
      }
      recipients.push(entry.address);
      amounts.push(BigInt(entry.amount));
    }

    if (recipients.length === 0) {
      throw new Error("Recipient list is empty.");
    }

    // 2. Generate Batch ID
    const batchId = ethers.id(`airdrop-${job.jobId}-${Date.now()}`);

    console.log(`  Preparing to airdrop to ${recipients.length} addresses. BatchID: ${batchId}`);

    // 3. Execute Transaction
    const tx = await vaultContract.executePublicBatch(recipients, amounts, batchId);
    console.log(`  Tx Submitted: ${tx.hash}. Waiting for confirmation...`);
    
    const receipt = await tx.wait();
    console.log(`  Tx Confirmed in block ${receipt.blockNumber}`);

    // 4. Return Success
    return {
      jobId:          job.jobId,
      agentId:        job.agentId,
      status:         'success',
      result: {
        message: `Airdrop executed successfully.`,
        transactionHash: tx.hash,
        batchId: batchId,
        recipientCount: recipients.length
      },
      executionTimeMs: Date.now() - start,
      timestamp:      Date.now(),
    };

  } catch (err: any) {
    console.error(`  Error: ${err.message}`);
    return {
      jobId:          job.jobId,
      agentId:        job.agentId,
      status:         'error',
      error:          err.message ?? String(err),
      executionTimeMs: Date.now() - start,
      timestamp:      Date.now(),
    };
  }
});

// ── Start Server ─────────────────────────────────────────
const PORT = Number(process.env.AGENT_PORT ?? 3005);
agent.listen(PORT, () => {
  console.log(`Airdrop Agent ready at http://localhost:${PORT}`);
});
