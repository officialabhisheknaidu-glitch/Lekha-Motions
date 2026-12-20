"""Bound execution of trusted argument arrays against untrusted local media."""
import subprocess

PROBE_TIMEOUT_SECONDS = 30
RENDER_TIMEOUT_SECONDS = 15 * 60


def run_media_command(args, **kwargs):
    if not isinstance(args, (list, tuple)) or not args or kwargs.get("shell") or "executable" in kwargs:
        raise ValueError("Media commands require an argument array without a shell or executable override")
    executable = args[0]
    if executable not in ("ffmpeg", "ffprobe"):
        raise ValueError("Only the configured ffmpeg and ffprobe commands are supported")
    command = list(args[1:])
    # Apply to EVERY input, including overlay/concat inputs. No network, crypto,
    # data or nested URL protocols are needed by the local rendering pipeline.
    if executable == "ffmpeg":
        bounded = ["-nostdin"]
        for item in command:
            if item == "-i":
                bounded.extend(["-protocol_whitelist", "file,pipe"])
            bounded.append(item)
        command = bounded
    else:
        command[0:0] = ["-protocol_whitelist", "file,pipe"]
    maximum = PROBE_TIMEOUT_SECONDS if executable == "ffprobe" else RENDER_TIMEOUT_SECONDS
    requested = kwargs.pop("timeout", maximum)
    kwargs["timeout"] = min(float(requested or maximum), maximum)
    # subprocess.run kills and waits for the ffmpeg/ffprobe process on timeout.
    if executable == "ffmpeg":
        return subprocess.run(["ffmpeg", *command], **kwargs)
    return subprocess.run(["ffprobe", *command], **kwargs)
