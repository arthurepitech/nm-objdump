#include <stdio.h>
#include "greet.h"

static int calls;

const char *greet_name(void)
{
    return "world";
}

int greet(const char *name)
{
    calls++;
    return printf("Hello, %s! (%d)\n", name, calls);
}
