/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Loads a whole file in memory, so that parsing never touches the disk
*/

#define _POSIX_C_SOURCE 200809L

#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/stat.h>
#include <unistd.h>
#include "file_buffer.h"

static load_status_t read_all(int fd, size_t size, file_buffer_t *buffer)
{
    size_t done = 0;
    ssize_t chunk = 0;

    buffer->data = malloc(size > 0 ? size : 1);
    if (buffer->data == NULL)
        return LOAD_ERROR;
    while (done < size) {
        chunk = read(fd, buffer->data + done, size - done);
        if (chunk <= 0) {
            file_buffer_free(buffer);
            return LOAD_ERROR;
        }
        done += (size_t)chunk;
    }
    buffer->size = size;
    return LOAD_OK;
}

load_status_t file_buffer_load(const char *path, file_buffer_t *buffer)
{
    struct stat info;
    load_status_t status = LOAD_OK;
    int fd = open(path, O_RDONLY);

    buffer->data = NULL;
    buffer->size = 0;
    if (fd < 0)
        return errno == ENOENT ? LOAD_NOT_FOUND : LOAD_ERROR;
    if (fstat(fd, &info) < 0)
        status = LOAD_ERROR;
    else if (S_ISDIR(info.st_mode))
        status = LOAD_IS_DIRECTORY;
    else
        status = read_all(fd, (size_t)info.st_size, buffer);
    close(fd);
    return status;
}

void file_buffer_free(file_buffer_t *buffer)
{
    free(buffer->data);
    buffer->data = NULL;
    buffer->size = 0;
}

/* Same wording as GNU binutils, so that the outputs can be compared. */
void report_load_error(const char *program, const char *path,
    load_status_t status)
{
    if (status == LOAD_NOT_FOUND)
        fprintf(stderr, "%s: '%s': No such file\n", program, path);
    else if (status == LOAD_IS_DIRECTORY)
        fprintf(stderr, "%s: Warning: '%s' is a directory\n", program, path);
    else
        fprintf(stderr, "%s: %s: cannot read the file\n", program, path);
}
