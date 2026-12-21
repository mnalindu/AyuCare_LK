import fs from 'node:fs';
import path from 'node:path';

/** C01: the GitHub Actions file for the mobile app, read as text (no YAML package is installed). */
const root = path.resolve(__dirname, '../../..');
const workflow = () => fs.readFileSync(path.join(root, '.github/workflows/mobile-ci.yml'), 'utf8');
const pkg = () =>
  JSON.parse(fs.readFileSync(path.join(root, 'mobile/package.json'), 'utf8')) as {
    scripts: Record<string, string>;
    devDependencies: Record<string, string>;
  };

describe('mobile CI', () => {
  it('runs on pull requests and pushes that change mobile/', () => {
    const text = workflow();
    expect(text).toMatch(/^on:\s*\n\s+push:[\s\S]*?paths:[\s\S]*?- 'mobile\/\*\*'/m);
    expect(text).toMatch(/\n {2}pull_request:\s*\n/);
    // A pull request without mobile/ changes skips the work, but its required checks still report.
    expect(text).toContain("grep -qE '^(mobile/|");
    for (const job of ['checks:']) expect(text).toMatch(new RegExp(`${job}[\\s\\S]*?if: needs.changes.outputs.mobile == 'true'`));
    expect(text).toMatch(/android-apk:[\s\S]*?needs: checks/);
  });

  it('uses Node with cached npm packages and installs with npm ci', () => {
    const text = workflow();
    expect(text).toContain('actions/setup-node@');
    expect(text).toMatch(/cache: npm/);
    expect(text).toContain('cache-dependency-path: mobile/package-lock.json');
    expect(text).toMatch(/run: npm ci\b/);
    expect(text).not.toMatch(/npm install\b/);
  });

  it('runs the format check, lint, typecheck and all tests, and none may fail quietly', () => {
    const text = workflow();
    for (const command of ['npm run format:check', 'npm run lint', 'npm run typecheck', 'npm test']) expect(text).toContain(command);
    expect(text).not.toMatch(/continue-on-error:\s*true/);
    expect(text).not.toMatch(/\|\|\s*true/);
    expect(pkg().scripts['format:check']).toMatch(/^prettier --check /);
    expect(pkg().devDependencies.prettier).toBeDefined();
  });

  it('builds a demo Android APK, checks that it starts, and uploads it', () => {
    const text = workflow();
    expect(text).toContain('expo prebuild --platform android');
    expect(text).toContain('assembleRelease');
    expect(text).toContain("EXPO_PUBLIC_DEMO_BUILD: 'true'");
    expect(text).toContain('actions/upload-artifact@');
    expect(text).toContain('app-release.apk');
    expect(text).toContain('android-emulator-runner@');
    expect(text).toContain('lk.ayucare.mobile');
  });

  it('holds no secret and no backend address', () => {
    const text = workflow();
    expect(text).not.toMatch(/secrets\./);
    expect(text).not.toMatch(/https?:\/\/(?!github\.com)/);
  });
});
