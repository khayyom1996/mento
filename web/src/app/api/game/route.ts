import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";
import { QUEST_GOAL, SHOP, achievementsFor, rankForXp, todayStr } from "@/lib/game";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const forest = await repo.getForest(session.childId);
  const tasks = await repo.tasksToday(session.childId);

  const achievements = achievementsFor({
    xp: forest.xp,
    streak: forest.streak,
    masteredCount: forest.masteredTopics.length,
    combo: forest.combo,
    coins: forest.coins,
    ownedHats: forest.ownedHats,
    tasksToday: tasks,
  });

  return NextResponse.json({
    forest,
    rank: rankForXp(forest.xp),
    achievements,
    quest: { goal: QUEST_GOAL, tasksToday: tasks, doneToday: forest.questDone === todayStr() },
    shop: SHOP,
  });
}
