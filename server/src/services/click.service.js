import Click from "../models/Click.js";

const recordClick = async ({
  urlId,
  ipAddress,
  userAgent,
  referrer,
}) => {
  const click = await Click.create({
    url: urlId,
    ipAddress,
    userAgent,
    referrer,
  });

  return click;
};

export default recordClick;