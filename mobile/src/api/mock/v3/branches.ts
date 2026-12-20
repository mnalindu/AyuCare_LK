import { sampleDirectory } from '@/config/directory.sample';

export function sampleChainName(chainId: string | undefined): string | null {
  return sampleDirectory.chains.find((c) => c.id === chainId)?.name ?? null;
}

/** Hospital group and branch as written on a sample bill. */
export function sampleBranchName(branchId: string): string {
  const branch = sampleDirectory.branches.find((b) => b.id === branchId);
  if (!branch) return 'Sample hospital';
  const chain = sampleChainName(branch.chainId);
  return chain ? `${chain}, ${branch.name}` : branch.name;
}
