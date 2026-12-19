package com.attivro.attendance;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AttivroAppUpdate")
public class AttivroAppUpdatePlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean cancelDownload = new AtomicBoolean(false);
    private Future<?> downloadFuture = null;

    @PluginMethod
    public void getAppVersion(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            String pkg = getContext().getPackageName();
            PackageInfo info = pm.getPackageInfo(pkg, 0);
            JSObject ret = new JSObject();
            ret.put("versionName", info.versionName != null ? info.versionName : "");
            ret.put("packageName", pkg);
            long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            ret.put("versionCode", (int) code);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not read app version", e);
        }
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        cancelDownload.set(true);
        call.resolve();
    }

    @PluginMethod
    public void downloadApk(PluginCall call) {
        String url = call.getString("url");
        String fileName = call.getString("fileName", "attivro-update.apk");
        if (url == null || url.isEmpty()) {
            call.reject("Missing url");
            return;
        }
        if (!isTrustedUrl(url)) {
            call.reject("Untrusted download URL");
            return;
        }

        cancelDownload.set(false);
        if (downloadFuture != null && !downloadFuture.isDone()) {
            call.reject("Download already in progress");
            return;
        }

        downloadFuture = executor.submit(() -> {
            PluginCall saved = call;
            File dir = new File(getContext().getCacheDir(), "apk-updates");
            if (!dir.exists() && !dir.mkdirs()) {
                saved.reject("Could not create download directory");
                return;
            }
            File outFile = new File(dir, fileName);
            HttpURLConnection conn = null;
            try {
                URL u = new URL(url);
                conn = (HttpURLConnection) u.openConnection();
                conn.setConnectTimeout(20_000);
                conn.setReadTimeout(60_000);
                conn.setInstanceFollowRedirects(true);
                conn.connect();
                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) {
                    saved.reject("Download failed (HTTP " + code + ")");
                    return;
                }
                long total = conn.getContentLengthLong();
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                try (InputStream in = conn.getInputStream();
                     DigestInputStream din = new DigestInputStream(in, digest);
                     FileOutputStream out = new FileOutputStream(outFile)) {
                    byte[] buf = new byte[8192];
                    long loaded = 0;
                    int read;
                    while ((read = din.read(buf)) != -1) {
                        if (cancelDownload.get()) {
                            outFile.delete();
                            saved.reject("Download cancelled");
                            return;
                        }
                        out.write(buf, 0, read);
                        loaded += read;
                        JSObject progress = new JSObject();
                        progress.put("loaded", loaded);
                        progress.put("total", total > 0 ? total : 0);
                        double percent = total > 0 ? (loaded * 100.0 / total) : -1;
                        progress.put("percent", percent);
                        notifyListeners("downloadProgress", progress);
                    }
                }
                String sha256 = bytesToHex(digest.digest());
                JSObject ret = new JSObject();
                ret.put("path", outFile.getAbsolutePath());
                ret.put("sha256", sha256);
                ret.put("sizeBytes", outFile.length());
                saved.resolve(ret);
            } catch (Exception e) {
                if (outFile.exists()) outFile.delete();
                saved.reject("Download failed", e);
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    @PluginMethod
    public void verifyApk(PluginCall call) {
        String path = call.getString("path");
        String expectedPackage = call.getString("packageName");
        Integer expectedVersionCode = call.getInt("versionCode");
        String expectedSha256 = normalizeHex(call.getString("sha256"));
        String expectedSigning = normalizeHex(call.getString("signingCertSha256"));

        if (path == null || expectedPackage == null || expectedVersionCode == null) {
            call.reject("Missing verification parameters");
            return;
        }
        File file = new File(path);
        if (!file.isFile()) {
            call.reject("APK file missing");
            return;
        }

        try {
            if (expectedSha256 != null && !expectedSha256.isEmpty()) {
                String actual = sha256File(file);
                if (!expectedSha256.equalsIgnoreCase(actual)) {
                    JSObject bad = new JSObject();
                    bad.put("ok", false);
                    bad.put("reason", "checksum_mismatch");
                    call.resolve(bad);
                    return;
                }
            }

            PackageManager pm = getContext().getPackageManager();
            int flags = Build.VERSION.SDK_INT >= 28
                    ? PackageManager.GET_SIGNING_CERTIFICATES
                    : PackageManager.GET_SIGNATURES;

            PackageInfo installedInfo = pm.getPackageInfo(getContext().getPackageName(), flags);
            long installedVc = Build.VERSION.SDK_INT >= 28
                    ? installedInfo.getLongVersionCode()
                    : installedInfo.versionCode;
            String installedSigning = readSigningSha256(installedInfo);

            PackageInfo archive = pm.getPackageArchiveInfo(path, flags);
            if (archive == null) {
                JSObject bad = new JSObject();
                bad.put("ok", false);
                bad.put("reason", "invalid_apk");
                call.resolve(bad);
                return;
            }
            if (archive.applicationInfo != null) {
                archive.applicationInfo.sourceDir = path;
                archive.applicationInfo.publicSourceDir = path;
            }
            if (!expectedPackage.equals(archive.packageName)) {
                JSObject bad = new JSObject();
                bad.put("ok", false);
                bad.put("reason", "package_mismatch");
                call.resolve(bad);
                return;
            }
            long vc = Build.VERSION.SDK_INT >= 28 ? archive.getLongVersionCode() : archive.versionCode;
            if ((int) vc <= (int) installedVc) {
                JSObject bad = new JSObject();
                bad.put("ok", false);
                bad.put("reason", "downgrade_blocked");
                call.resolve(bad);
                return;
            }
            if ((int) vc != expectedVersionCode.intValue()) {
                JSObject bad = new JSObject();
                bad.put("ok", false);
                bad.put("reason", "version_mismatch");
                call.resolve(bad);
                return;
            }

            String signingSha = readSigningSha256(archive);
            if (installedSigning == null || signingSha == null
                    || !installedSigning.equalsIgnoreCase(signingSha)) {
                JSObject bad = new JSObject();
                bad.put("ok", false);
                bad.put("reason", "signing_mismatch");
                call.resolve(bad);
                return;
            }
            if (expectedSigning != null && !expectedSigning.isEmpty()
                    && !expectedSigning.equalsIgnoreCase(signingSha)) {
                JSObject bad = new JSObject();
                bad.put("ok", false);
                bad.put("reason", "signing_mismatch");
                call.resolve(bad);
                return;
            }

            JSObject ok = new JSObject();
            ok.put("ok", true);
            ok.put("packageName", archive.packageName);
            ok.put("versionCode", (int) vc);
            ok.put("sha256", sha256File(file));
            if (signingSha != null) ok.put("signingCertSha256", signingSha);
            call.resolve(ok);
        } catch (Exception e) {
            call.reject("Verification failed", e);
        }
    }

    @PluginMethod
    public void getInstallCapability(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            boolean can = getContext().getPackageManager().canRequestPackageInstalls();
            ret.put("canInstall", can);
            ret.put("needsPermission", !can);
        } else {
            ret.put("canInstall", true);
            ret.put("needsPermission", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(intent);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open install settings", e);
        }
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        String path = call.getString("path");
        if (path == null) {
            call.reject("Missing path");
            return;
        }
        File file = new File(path);
        if (!file.isFile()) {
            call.reject("APK not found");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (!getContext().getPackageManager().canRequestPackageInstalls()) {
                JSObject ret = new JSObject();
                ret.put("launched", false);
                ret.put("needsPermission", true);
                call.resolve(ret);
                return;
            }
        }
        try {
            String authority = getContext().getPackageName() + ".fileprovider";
            Uri uri = FileProvider.getUriForFile(getContext(), authority, file);
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                intent = new Intent(Intent.ACTION_INSTALL_PACKAGE);
                intent.setData(uri);
                intent.putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true);
                intent.putExtra(Intent.EXTRA_RETURN_RESULT, true);
            } else {
                intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(uri, "application/vnd.android.package-archive");
            }
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(call, intent, "installApkResult");
        } catch (Exception e) {
            call.reject("Could not start installer", e);
        }
    }

    @ActivityCallback
    private void installApkResult(PluginCall call, ActivityResult result) {
        JSObject ret = new JSObject();
        ret.put("needsPermission", false);
        int rc = result.getResultCode();
        if (rc == Activity.RESULT_OK) {
            ret.put("launched", true);
            ret.put("status", "confirmed");
        } else if (rc == Activity.RESULT_CANCELED) {
            ret.put("launched", true);
            ret.put("status", "cancelled");
        } else {
            ret.put("launched", true);
            ret.put("status", "failed");
            ret.put("androidResultCode", rc);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void deleteApk(PluginCall call) {
        String path = call.getString("path");
        if (path != null) {
            File f = new File(path);
            if (f.exists()) f.delete();
        }
        call.resolve();
    }

    private boolean isTrustedUrl(String url) {
        try {
            URL u = new URL(url);
            if (!"https".equalsIgnoreCase(u.getProtocol())) return false;
            return u.getHost().endsWith(".supabase.co")
                    && u.getPath().contains("/storage/v1/object/public/app-releases/");
        } catch (Exception e) {
            return false;
        }
    }

    private static String normalizeHex(String v) {
        if (v == null) return null;
        return v.trim().toLowerCase().replace(":", "");
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private static String sha256File(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new java.io.FileInputStream(file);
             DigestInputStream din = new DigestInputStream(in, digest)) {
            byte[] buf = new byte[8192];
            while (din.read(buf) != -1) { /* drain */ }
        }
        return bytesToHex(digest.digest());
    }

    private static String readSigningSha256(PackageInfo info) throws Exception {
        if (Build.VERSION.SDK_INT >= 28 && info.signingInfo != null) {
            if (info.signingInfo.getSigningCertificateHistory() != null
                    && info.signingInfo.getSigningCertificateHistory().length > 0) {
                byte[] cert = info.signingInfo.getSigningCertificateHistory()[0].toByteArray();
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                return bytesToHex(md.digest(cert));
            }
        }
        if (info.signatures != null && info.signatures.length > 0) {
            byte[] cert = info.signatures[0].toByteArray();
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return bytesToHex(md.digest(cert));
        }
        return null;
    }
}