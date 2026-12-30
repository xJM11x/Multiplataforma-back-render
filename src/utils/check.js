const checkLanguage = (language) => {
    if(language != "en" && language != "fr"){
        return false
    }
    return true;
}

module.exports = {
    checkLanguage
};