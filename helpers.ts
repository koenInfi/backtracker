import { FireGunCommand, RotateTurretCommand, type ICommand } from "./commands";
import type { TankScanEvent, TankState, Vector } from "./messages";

function findClosestTank(
  me: TankState,
  enemies: TankScanEvent[],
): TankScanEvent | null {
  let closestEnemy: TankScanEvent | null = null;
  let closestDistance = Infinity;

  for (const enemy of enemies) {
    const deltaX = me.Location.X - enemy.Location.X;
    const deltaY = me.Location.Y - enemy.Location.Y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    if (distance < closestDistance) {
      closestDistance = distance;
      closestEnemy = enemy;
    }
  }

  return closestEnemy;
}

function normalizeAngle(degrees: number): number {
  return ((degrees + 540) % 360) - 180;
}

function getAngleToTarget(me: TankState, target: TankScanEvent): number {
  const deltaX = target.Location.X - me.Location.X;
  const deltaY = target.Location.Y - me.Location.Y;
  return Math.atan2(deltaY, deltaX) * (180 / Math.PI);
}

function getDistance(me: TankState, target: TankScanEvent): number {
  const deltaX = me.Location.X - target.Location.X;
  const deltaY = me.Location.Y - target.Location.Y;
  return Math.sqrt(deltaX * deltaX + deltaY * deltaY);
}

function isEnemyInRange(me: TankState, enemy: TankScanEvent): boolean {
  const distance = getDistance(me, enemy);
  return distance <= 500;
}

function aimSlightlyInFrontOfEnemy(
  me: TankState,
  enemy: TankScanEvent,
): RotateTurretCommand {
  const angleToEnemy = getAngleToTarget(me, enemy);
  const turretRotation = normalizeAngle(angleToEnemy - me.TurretHeading);
  return new RotateTurretCommand(turretRotation);
}

export function fireOrAim(
  enemies: TankScanEvent[],
  myTank: TankState,
  onlyOneEnemy: boolean = false,
): ICommand {
  const closestEnemy = findClosestTank(myTank, enemies);

  if (
    (!enemies.some((enemy) => isEnemyInRange(myTank, enemy)) &&
      !onlyOneEnemy) ||
    !closestEnemy
  ) {
    return new RotateTurretCommand(7);
  }

  const aimCommand = aimSlightlyInFrontOfEnemy(myTank, closestEnemy);
  const canFire = myTank.GunEnergy.Value >= myTank.GunEnergy.Max;

  if (canFire) {
    return new FireGunCommand();
  }

  return aimCommand;
}
