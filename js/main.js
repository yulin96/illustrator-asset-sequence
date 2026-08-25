(function () {
    "use strict";

    var CONFIG_KEY = "assetSequenceConfigV1";
    var polling = false;
    var timer = null;
    var knownCount = 0;
    var nextNumber = 1;
    var documentKey = "";

    var startInput = document.getElementById("start");
    var stepInput = document.getElementById("step");
    var digitsInput = document.getElementById("digits");
    var prefixInput = document.getElementById("prefix");
    var suffixInput = document.getElementById("suffix");
    var preview = document.getElementById("preview");
    var status = document.getElementById("status");
    var toggleButton = document.getElementById("toggleButton");
    var continueButton = document.getElementById("continueButton");
    var batchButton = document.getElementById("batchButton");
    var inputs = [startInput, stepInput, digitsInput, prefixInput, suffixInput];

    function evalScript(script, callback) {
        if (!window.__adobe_cep__) {
            callback("ERROR\tCEP 接口不可用");
            return;
        }
        window.__adobe_cep__.evalScript(script, callback);
    }

    function integerValue(input, fallback) {
        var value = parseInt(input.value, 10);
        return isNaN(value) ? fallback : value;
    }

    function padded(value, digits) {
        var sign = value < 0 ? "-" : "";
        var text = String(Math.abs(value));
        while (text.length < digits) text = "0" + text;
        return sign + text;
    }

    function configuredName(number) {
        return prefixInput.value + padded(number, integerValue(digitsInput, 0)) + suffixInput.value;
    }

    function currentName() {
        return configuredName(nextNumber);
    }

    function configIsValid() {
        return !isNaN(integerValue(startInput, NaN)) &&
            integerValue(stepInput, 0) >= 1 &&
            integerValue(digitsInput, -1) >= 0 &&
            integerValue(digitsInput, -1) <= 12;
    }

    function readConfig() {
        try {
            var saved = JSON.parse(window.localStorage.getItem(CONFIG_KEY) || "{}");
            if (saved.start !== undefined) startInput.value = saved.start;
            if (saved.step !== undefined) stepInput.value = saved.step;
            if (saved.digits !== undefined) digitsInput.value = saved.digits;
            if (saved.prefix !== undefined) prefixInput.value = saved.prefix;
            if (saved.suffix !== undefined) suffixInput.value = saved.suffix;
        } catch (ignore) {}
    }

    function saveConfig() {
        try {
            window.localStorage.setItem(CONFIG_KEY, JSON.stringify({
                start: startInput.value,
                step: stepInput.value,
                digits: digitsInput.value,
                prefix: prefixInput.value,
                suffix: suffixInput.value
            }));
        } catch (ignore) {}
    }

    function updatePreview() {
        preview.textContent = configuredName(integerValue(startInput, 1));
    }

    function setStatus(text, isError) {
        status.textContent = text;
        status.className = isError ? "status error" : "status";
    }

    function setRunning(running) {
        polling = running;
        toggleButton.textContent = running ? "停止自动命名" : "开始自动命名";
        toggleButton.className = running ? "danger" : "primary";
        continueButton.disabled = running;
        batchButton.disabled = running;
        for (var i = 0; i < inputs.length; i++) inputs[i].disabled = running;
    }

    function stop(message, isError) {
        polling = false;
        if (timer !== null) window.clearTimeout(timer);
        timer = null;
        setRunning(false);
        setStatus(message || "已停止", !!isError);
        startInput.value = nextNumber;
        saveConfig();
        updatePreview();
    }

    function schedulePoll() {
        if (!polling) return;
        timer = window.setTimeout(poll, 350);
    }

    function poll() {
        if (!polling) return;
        var args = [
            knownCount,
            nextNumber,
            integerValue(stepInput, 1),
            integerValue(digitsInput, 0),
            JSON.stringify(prefixInput.value),
            JSON.stringify(suffixInput.value),
            JSON.stringify(documentKey)
        ].join(",");

        evalScript("AssetSequence.renameNewAssets(" + args + ")", function (result) {
            if (!polling) return;
            var parts = String(result).split("\t");
            if (parts[0] !== "OK") {
                stop(parts[1] || "自动命名失败", true);
                return;
            }

            knownCount = parseInt(parts[1], 10);
            nextNumber = parseInt(parts[2], 10);
            var renamed = parseInt(parts[3], 10);
            preview.textContent = currentName();
            if (renamed > 0) {
                setStatus("已命名 " + renamed + " 个新资源；等待下一个：" + currentName(), false);
            }
            schedulePoll();
        });
    }

    function start() {
        if (!configIsValid()) {
            setStatus("请检查起始序号、步长和补零位数。", true);
            return;
        }

        saveConfig();
        evalScript("AssetSequence.getSnapshot()", function (result) {
            var parts = String(result).split("\t");
            if (parts[0] !== "OK") {
                setStatus(parts[1] || "无法读取当前文档", true);
                return;
            }

            knownCount = parseInt(parts[1], 10);
            documentKey = parts[2];
            nextNumber = integerValue(startInput, 1);
            setRunning(true);
            preview.textContent = currentName();
            setStatus("运行中；下一个名称：" + currentName(), false);
            schedulePoll();
        });
    }

    function continueNumbering() {
        if (!configIsValid()) {
            setStatus("请检查起始序号、步长和补零位数。", true);
            return;
        }

        var args = [
            integerValue(startInput, 1),
            integerValue(stepInput, 1),
            JSON.stringify(prefixInput.value),
            JSON.stringify(suffixInput.value)
        ].join(",");

        evalScript("AssetSequence.findNextNumber(" + args + ")", function (result) {
            var parts = String(result).split("\t");
            if (parts[0] !== "OK") {
                setStatus(parts[1] || "读取资源名称失败", true);
                return;
            }
            startInput.value = parts[1];
            saveConfig();
            updatePreview();
            setStatus(parseInt(parts[2], 10) > 0 ?
                "已匹配 " + parts[2] + " 个资源；下一个名称：" + configuredName(parseInt(parts[1], 10)) :
                "没有匹配当前前后缀的编号，保留当前起始序号。", false);
        });
    }

    function batchRename() {
        if (!configIsValid()) {
            setStatus("请检查起始序号、步长和补零位数。", true);
            return;
        }
        if (!window.confirm("将按当前规则重命名资源导出面板中的所有资源。是否继续？")) return;

        var args = [
            integerValue(startInput, 1),
            integerValue(stepInput, 1),
            integerValue(digitsInput, 0),
            JSON.stringify(prefixInput.value),
            JSON.stringify(suffixInput.value)
        ].join(",");

        evalScript("AssetSequence.renameAllAssets(" + args + ")", function (result) {
            var parts = String(result).split("\t");
            if (parts[0] !== "OK") {
                setStatus(parts[1] || "批量重命名失败", true);
                return;
            }
            startInput.value = parts[2];
            saveConfig();
            updatePreview();
            setStatus("完成：已重命名 " + parts[1] + " 个资源；下一个名称：" + configuredName(parseInt(parts[2], 10)), false);
        });
    }

    for (var i = 0; i < inputs.length; i++) {
        inputs[i].addEventListener("input", function () {
            saveConfig();
            updatePreview();
        });
    }
    toggleButton.addEventListener("click", function () {
        if (polling) stop("已停止", false);
        else start();
    });
    continueButton.addEventListener("click", continueNumbering);
    batchButton.addEventListener("click", batchRename);
    window.addEventListener("beforeunload", function () {
        if (timer !== null) window.clearTimeout(timer);
    });

    readConfig();
    updatePreview();
})();
