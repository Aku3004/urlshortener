const isValidExpirationDate = (value) => {
  if (!value) {
    return true;
  }

  const expirationDate = new Date(value);

  if (Number.isNaN(expirationDate.getTime())) {
    return false;
  }

  return expirationDate > new Date();
};

export default isValidExpirationDate;