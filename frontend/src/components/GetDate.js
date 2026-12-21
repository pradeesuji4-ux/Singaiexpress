export const dateCheck = (param) => {
    if (!param || typeof param !== "string") {
        return "Not available";
    }

    const parsedDate = new Date(param);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
};
