import type { ProctoringViolation } from '../types';

export type ViolationListener = (violations: ProctoringViolation[]) => void;

class ProctoringService {
  private violations: ProctoringViolation[] = [];
  private listeners: ViolationListener[] = [];
  private tabSwitchCount = 0;
  private isMonitoring = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  startMonitoring(onViolation?: ViolationListener): void {
    this.violations = [];
    this.tabSwitchCount = 0;
    this.isMonitoring = true;
    if (onViolation) {
      this.subscribe(onViolation);
    }
  }

  stopMonitoring(): void {
    this.isMonitoring = false;
    this.listeners = [];
  }

  subscribe(listener: ViolationListener): void {
    this.listeners.push(listener);
    listener([...this.violations]);
  }

  getViolations(): ProctoringViolation[] {
    return [...this.violations];
  }

  getTabSwitchCount(): number {
    return this.tabSwitchCount;
  }

  /**
   * Manually register a simulated proctoring alert (e.g. from camera widgets)
   */
  addViolation(type: ProctoringViolation['type'], description: string): void {
    if (!this.isMonitoring) return;

    const violation: ProctoringViolation = {
      timestamp: new Date().toLocaleTimeString(),
      type,
      description,
    };

    this.violations.push(violation);
    this.notify();
  }

  /**
   * Listen to tab changes
   */
  private handleVisibilityChange = () => {
    if (!this.isMonitoring) return;

    if (document.hidden) {
      this.tabSwitchCount++;
      this.addViolation(
        'tab_switch',
        `Browser tab switched away (Incident #${this.tabSwitchCount})`
      );
    }
  };

  private notify() {
    this.listeners.forEach((l) => l([...this.violations]));
  }
}

export const proctoringService = new ProctoringService();
