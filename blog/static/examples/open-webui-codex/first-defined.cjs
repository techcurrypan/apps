function firstDefined(values) {
	for (const value of values) {
		if (value !== null && value !== undefined) {
			return value;
		}
	}
	return null;
}

module.exports = firstDefined;
