/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Reader for static libraries (ar archives, GNU and BSD names)
*/

#ifndef ARCHIVE_H_
    #define ARCHIVE_H_

    #include <stdbool.h>
    #include <stddef.h>
    #include <stdint.h>

    #define ARCHIVE_NAME_MAX 256

typedef struct archive_member_s {
    char name[ARCHIVE_NAME_MAX];
    const uint8_t *data;
    size_t size;
} archive_member_t;

typedef struct archive_s {
    const uint8_t *data;
    size_t size;
    size_t cursor;
    const char *long_names;
    size_t long_names_size;
} archive_t;

typedef enum archive_step_e {
    ARCHIVE_MEMBER,
    ARCHIVE_END,
    ARCHIVE_MALFORMED
} archive_step_t;

bool is_archive(const uint8_t *data, size_t size);
void archive_open(archive_t *archive, const uint8_t *data, size_t size);
archive_step_t archive_next(archive_t *archive, archive_member_t *member);

#endif /* !ARCHIVE_H_ */
