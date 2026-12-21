import { executeTaskClick, getUserTaskPacks } from '../services/task.service.js';

export async function getMyTaskPacks(req, res) {
  const packs = await getUserTaskPacks(req.user.id);

  res.status(200).json({
    success: true,
    data: { packs },
  });
}

export async function clickTask(req, res) {
  const result = await executeTaskClick(req.user.id, req.params.subscriptionId);

  res.status(200).json({
    success: true,
    data: result,
  });
}
