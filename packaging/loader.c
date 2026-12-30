#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include "payload.h"

int main(int argc, char **argv) {
    int fd = open("/proc/self/exe", O_RDONLY);
    if (fd < 0) { perror("CodexN"); return 1; }
    char descriptor[48];
    snprintf(descriptor, sizeof descriptor, "/proc/self/fd/%d", fd);
    char **args = calloc((size_t)argc + 9, sizeof *args);
    if (!args) { perror("CodexN"); return 1; }
    args[0] = "bash";
    args[1] = "-c";
    args[2] = installer;
    args[3] = "CodexN";
    args[4] = descriptor;
    args[5] = archive_size;
    args[6] = digest;
    for (int i = 1; i < argc; ++i) args[i+6] = argv[i];
    unsetenv("BASH_ENV");
    execv("/bin/bash", args);
    perror("CodexN");
    return 1;
}
