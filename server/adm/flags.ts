export interface FeatureFlag {
  name: string;
  enabled: boolean;
  rolloutPercentage: number;
  conditions?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export class FeatureFlagManager {
  private flags = new Map<string, FeatureFlag>();
  
  public async enable(flagName: string, conditions?: Record<string, any>): Promise<void> {
    console.log(`🚩 ADM: Enabling feature flag: ${flagName}`);
    
    const flag: FeatureFlag = {
      name: flagName,
      enabled: true,
      rolloutPercentage: 100,
      conditions,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.flags.set(flagName, flag);
  }

  public async disable(flagName: string): Promise<void> {
    console.log(`🚩 ADM: Disabling feature flag: ${flagName}`);
    
    const flag = this.flags.get(flagName);
    if (flag) {
      flag.enabled = false;
      flag.updatedAt = new Date();
    }
  }

  public async enableCanary(flagName: string, percentage: number): Promise<void> {
    console.log(`🚩 ADM: Setting canary rollout for ${flagName}: ${percentage}%`);
    
    let flag = this.flags.get(flagName);
    if (!flag) {
      flag = {
        name: flagName,
        enabled: true,
        rolloutPercentage: percentage,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.flags.set(flagName, flag);
    } else {
      flag.rolloutPercentage = percentage;
      flag.enabled = true;
      flag.updatedAt = new Date();
    }
  }

  public isEnabled(flagName: string, userId?: string): boolean {
    const flag = this.flags.get(flagName);
    if (!flag || !flag.enabled) {
      return false;
    }

    // For canary rollouts, use deterministic user-based selection
    if (flag.rolloutPercentage < 100 && userId) {
      const hash = this.hashUserId(userId);
      const bucket = hash % 100;
      return bucket < flag.rolloutPercentage;
    }

    return flag.rolloutPercentage >= 100;
  }

  public getFlag(flagName: string): FeatureFlag | undefined {
    return this.flags.get(flagName);
  }

  public getAllFlags(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  private hashUserId(userId: string): number {
    // Simple hash function for consistent user bucketing
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
}