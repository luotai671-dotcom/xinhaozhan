import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SERVICES_PATH = path.join(ROOT, 'src', 'data', 'services.json');

const EXPECTED_BRANDS: Record<string, { url: string; code: string; coupon: string }> = {
  闪电鼠: { url: 'https://chenpin.shandianshuaff.com/#/?code=m28TvPVX', code: 'm28TvPVX', coupon: 'sd88' },
  大佬云: { url: 'https://chenpin01.dalaoyunaff.com/#/?code=GQ6CL6Km', code: 'GQ6CL6Km', coupon: 'dly88' },
  榴莲云: { url: 'https://chenpingan.liulianyunaff.com/#/?code=7pdjs9zt', code: '7pdjs9zt', coupon: 'll88' },
  神行加速: { url: 'https://chenpingan01.shenxingaff.com/#/?code=RZ48f9wP', code: 'RZ48f9wP', coupon: 'sx0077' },
  云界线: { url: 'https://chenpinga.yunjiexianaff.com/#/?code=rTCMGvQT', code: 'rTCMGvQT', coupon: 'yjx888' },
  环球梯: { url: 'https://chenpingan01.huanqiutiaff.com/#/?code=FGCcYdFo', code: 'FGCcYdFo', coupon: 'hq66' },
  极连云: { url: 'https://haozevpn.jlyvipaff.com/#/?code=6h2TMD5b', code: '6h2TMD5b', coupon: 'jly888' },
  光速云: { url: 'https://hu8jnfv.gsyvipaff.com/#/?code=vELLETdq', code: 'vELLETdq', coupon: '暂无提供' },
  光年梯: { url: 'https://gnt001.gntvipaff.cc/#/?code=rN3ybxa7', code: 'rN3ybxa7', coupon: '暂无提供' },
  隐形人: { url: 'https://lw.invisibleaff.com/#/?code=8msgQBgl', code: '8msgQBgl', coupon: 'yxr888' },
  飞V: { url: 'https://xz.flyvaff.com/#/?code=MfoDYZhb', code: 'MfoDYZhb', coupon: 'fly1111' },
  二猫云: { url: 'https://server.ermaotztz3.homes/#/?code=Vf45aB7S', code: 'Vf45aB7S', coupon: '暂无提供' },
  闪跃: { url: 'https://koolykh88.flashleapaff.com/#/?code=vIqdvntr', code: 'vIqdvntr', coupon: 'shanyue' },
  灵动云: { url: 'https://xv.lingdongaff.com/#/?code=o90hdEVFl', code: 'o90hdEVFl', coupon: 'ld888' },
  梯子云: { url: 'https://hz.ladderaff.com/#/?code=F0toRraB', code: 'F0toRraB', coupon: '2hy85' },
  暮光加速: { url: 'https://njn.twilightaff.com/#/?code=AwUDlUfF', code: 'AwUDlUfF', coupon: 'mm88' },
  浪网: { url: 'https://sa.wavenetaff.com/#/?code=SYKgKyc7', code: 'SYKgKyc7', coupon: 'lw888' },
  边缘节点: { url: 'https://wep.edgenovaaff.com/#/?code=papME7sh', code: 'papME7sh', coupon: 'xk808' },
  速界: { url: 'https://pygllc.speedworldaff.cc/#/?code=ll8LjYBJ', code: 'll8LjYBJ', coupon: 'sujie80' },
  瞬云: { url: 'https://ddd.jichang.best/#/register?code=weN73kGq', code: 'weN73kGq', coupon: '暂无提供' },
  云图: { url: 'https://super.ytjcok.org/#/register?code=BKvuyYJI', code: 'BKvuyYJI', coupon: '暂无提供' },
  鲲鹏加速: { url: 'https://kunpengjiasu.com/#/register?code=oBWoiCcv', code: 'oBWoiCcv', coupon: '暂无提供' },
  星岛梦: { url: 'https://rweqr.xdmttt4.click/#/?code=lSVhHFnY', code: 'lSVhHFnY', coupon: '暂无提供' },
};

export function checkBrandLinks(): void {
  const services = JSON.parse(fs.readFileSync(SERVICES_PATH, 'utf-8'));
  const seenUrls = new Set<string>();

  for (const item of services) {
    const expected = EXPECTED_BRANDS[item.name];
    if (!expected) throw new Error(`Unexpected brand in services.json: ${item.name}`);
    if (item.affiliateUrl !== expected.url) {
      throw new Error(`Affiliate URL mismatch for ${item.name}: got "${item.affiliateUrl}"`);
    }
    if (item.inviteCode !== expected.code) {
      throw new Error(`Invite code mismatch for ${item.name}: got "${item.inviteCode}"`);
    }
    if (item.coupon !== expected.coupon) {
      throw new Error(`Coupon mismatch for ${item.name}: got "${item.coupon}"`);
    }
    if (!item.affiliateUrl.includes(item.inviteCode)) {
      throw new Error(`Affiliate URL for ${item.name} does not contain invite code ${item.inviteCode}`);
    }
    if (seenUrls.has(item.affiliateUrl)) {
      throw new Error(`Duplicate affiliateUrl: ${item.affiliateUrl}`);
    }
    seenUrls.add(item.affiliateUrl);
  }

  // Ensure brand components do not hardcode affiliate links
  const brandCompDir = path.join(ROOT, 'src', 'components', 'brand');
  for (const file of fs.readdirSync(brandCompDir)) {
    const content = fs.readFileSync(path.join(brandCompDir, file), 'utf-8');
    if (/https?:\/\/[^\s"']*(aff\.|jichang\.best|ytjcok\.org|kunpengjiasu|xdmttt4|ermaotztz3)/i.test(content)) {
      throw new Error(`Hardcoded affiliate URL found in component ${file}`);
    }
  }

  console.log('[check-brand-links] PASS: All 23 affiliate URLs, invite codes, and coupons match 100%, with 0 hardcoded links in components.');
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-brand-links.ts')
) {
  checkBrandLinks();
}
