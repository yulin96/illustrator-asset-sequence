#target illustrator

var AssetSequence = AssetSequence || {};

AssetSequence.documentKey = function (doc) {
    var path = "";
    try {
        path = doc.fullName.fsName;
    } catch (ignore) {
        path = "unsaved:" + doc.name;
    }
    return path;
};

AssetSequence.cleanMessage = function (message) {
    return String(message).replace(/[\t\r\n]+/g, " ");
};

AssetSequence.padNumber = function (value, digits) {
    var sign = value < 0 ? "-" : "";
    var text = String(Math.abs(value));
    while (text.length < digits) text = "0" + text;
    return sign + text;
};

AssetSequence.getSnapshot = function () {
    try {
        if (app.documents.length === 0) return "ERROR\t请先打开 Illustrator 文档。";
        var doc = app.activeDocument;
        return "OK\t" + doc.assets.length + "\t" + AssetSequence.documentKey(doc);
    } catch (error) {
        return "ERROR\t" + AssetSequence.cleanMessage(error.message || error);
    }
};

AssetSequence.renameNewAssets = function (knownCount, nextNumber, step, digits, prefix, suffix, expectedDocumentKey) {
    try {
        if (app.documents.length === 0) return "ERROR\t文档已经关闭，自动命名已停止。";

        var doc = app.activeDocument;
        if (AssetSequence.documentKey(doc) !== expectedDocumentKey) {
            return "ERROR\t检测到当前文档已切换，请在目标文档中重新启动。";
        }

        var count = doc.assets.length;
        if (count < knownCount) {
            knownCount = count;
        }

        var renamed = 0;
        for (var i = knownCount; i < count; i++) {
            var name = prefix + AssetSequence.padNumber(nextNumber, digits) + suffix;
            doc.assets[i].assetName = name;
            nextNumber += step;
            renamed++;
        }

        return "OK\t" + count + "\t" + nextNumber + "\t" + renamed;
    } catch (error) {
        return "ERROR\t" + AssetSequence.cleanMessage(error.message || error);
    }
};

AssetSequence.extractNumber = function (name, prefix, suffix) {
    if (name.indexOf(prefix) !== 0) return null;
    if (suffix.length > 0 && name.substring(name.length - suffix.length) !== suffix) return null;

    var end = suffix.length > 0 ? name.length - suffix.length : name.length;
    var middle = name.substring(prefix.length, end);
    if (!/^-?\d+$/.test(middle)) return null;
    return parseInt(middle, 10);
};

AssetSequence.findNextNumber = function (fallbackStart, step, prefix, suffix) {
    try {
        if (app.documents.length === 0) return "ERROR\t请先打开 Illustrator 文档。";
        var assets = app.activeDocument.assets;
        var maximum = null;
        var matched = 0;

        for (var i = 0; i < assets.length; i++) {
            var value = AssetSequence.extractNumber(String(assets[i].assetName), prefix, suffix);
            if (value !== null) {
                if (maximum === null || value > maximum) maximum = value;
                matched++;
            }
        }

        var next = maximum === null ? fallbackStart : maximum + step;
        return "OK\t" + next + "\t" + matched;
    } catch (error) {
        return "ERROR\t" + AssetSequence.cleanMessage(error.message || error);
    }
};

AssetSequence.renameAllAssets = function (startNumber, step, digits, prefix, suffix) {
    try {
        if (app.documents.length === 0) return "ERROR\t请先打开 Illustrator 文档。";
        var assets = app.activeDocument.assets;
        var number = startNumber;

        for (var i = 0; i < assets.length; i++) {
            assets[i].assetName = prefix + AssetSequence.padNumber(number, digits) + suffix;
            number += step;
        }

        return "OK\t" + assets.length + "\t" + number;
    } catch (error) {
        return "ERROR\t" + AssetSequence.cleanMessage(error.message || error);
    }
};
