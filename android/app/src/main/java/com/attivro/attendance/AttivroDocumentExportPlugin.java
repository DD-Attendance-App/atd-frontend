package com.attivro.attendance;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.io.OutputStream;

@CapacitorPlugin(name = "AttivroDocumentExport")
public class AttivroDocumentExportPlugin extends Plugin {

    private String pendingBase64;

    @PluginMethod
    public void saveSpreadsheet(PluginCall call) {
        String fileName = call.getString("fileName", "Attivro-report.xlsx");
        String base64 = call.getString("base64");
        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing file data");
            return;
        }
        pendingBase64 = base64;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        intent.putExtra(Intent.EXTRA_TITLE, fileName);
        startActivityForResult(call, intent, "saveSpreadsheetResult");
    }

    @ActivityCallback
    private void saveSpreadsheetResult(PluginCall call, ActivityResult result) {
        if (result.getResultCode() == Activity.RESULT_CANCELED) {
            pendingBase64 = null;
            JSObject r = new JSObject();
            r.put("saved", false);
            r.put("cancelled", true);
            call.resolve(r);
            return;
        }
        Uri uri = result.getData() != null ? result.getData().getData() : null;
        if (uri == null) {
            pendingBase64 = null;
            call.reject("No file location was selected");
            return;
        }
        String b64 = pendingBase64;
        pendingBase64 = null;
        if (b64 == null) {
            call.reject("File data expired — try the download again");
            return;
        }
        try {
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new IOException("Cannot open destination");
                out.write(bytes);
            }
            JSObject r = new JSObject();
            r.put("saved", true);
            r.put("uri", uri.toString());
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Could not save spreadsheet", e);
        }
    }
}