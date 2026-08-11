import mongoose from "mongoose";
import Click from "../models/Click.js";

const getUrlAnalytics = async (urlId) => {
  const objectId = new mongoose.Types.ObjectId(urlId);

  const now = new Date();

  // Beginning of today
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  // Beginning of this week
  const startOfWeek = new Date(now);

  const day = startOfWeek.getDay();

  const difference = day === 0 ? 6 : day - 1;

  startOfWeek.setDate(
    startOfWeek.getDate() - difference
  );

  startOfWeek.setHours(0, 0, 0, 0);

  const analytics = await Click.aggregate([
    {
      $match: {
        url: objectId,
      },
    },

    {
      $facet: {
        totalClicks: [
          {
            $count: "count",
          },
        ],

        clicksToday: [
          {
            $match: {
              clickedAt: {
                $gte: startOfToday,
              },
            },
          },
          {
            $count: "count",
          },
        ],

        clicksThisWeek: [
          {
            $match: {
              clickedAt: {
                $gte: startOfWeek,
              },
            },
          },
          {
            $count: "count",
          },
        ],
      },
    },
  ]);

  const result = analytics[0];

  return {
    totalClicks:
      result.totalClicks[0]?.count || 0,

    clicksToday:
      result.clicksToday[0]?.count || 0,

    clicksThisWeek:
      result.clicksThisWeek[0]?.count || 0,
  };
};

export default getUrlAnalytics;